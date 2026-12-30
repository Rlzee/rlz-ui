import { realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { Node, Project, ts, type SourceFile } from "ts-morph";
import {
  ICON_LIBS,
  type IconConfig,
  type PresetComponentCustomization,
} from "@rlzee/registry";
import { transformPresetComponent, updateIcons } from "@rlzee/preset-transform";
import { sourcePreviewComponents, isSourcePreviewComponent } from "./catalog";
import { instrumentPreviewSource } from "./instrument.server";
import { injectScenarioConsumers } from "./consumers.server";
import { previewSelectionDefinition } from "./selection";
import {
  playgroundExamples,
  playgroundScenarios,
} from "@creator/features/live-preview/lib/playground-examples";
import { type SourcePreviewBundle } from "./types";
import { createSourceCache } from "@creator/features/live-preview/lib/source-cache.server";
import { sourcePreviewCompileEdits } from "./compile-edits";

const cachedPreview = createSourceCache<SourcePreviewBundle>();

const require = createRequire(path.join(process.cwd(), "package.json"));
const EXTERNALS = new Set([
  "react",
  "react/jsx-runtime",
  "react-dom",
  "class-variance-authority",
  "cn",
  ...Object.values(ICON_LIBS).map(({ package: packageName }) => packageName),
  "next/link",
  "recharts",
]);

function external(id: string) {
  return EXTERNALS.has(id) || /^@base-ui\/react\/[a-z-]+$/.test(id);
}

/** Node's resolver does not infer TS extensions outside the tsx test runner. */
async function resolveSourceImport(filename: string, specifier: string) {
  if (!specifier.startsWith("."))
    return createRequire(filename).resolve(specifier);
  const absolute = path.resolve(path.dirname(filename), specifier);
  const candidates = path.extname(absolute)
    ? [
        absolute,
        absolute.replace(/\.js$/, ".ts"),
        absolute.replace(/\.js$/, ".tsx"),
      ]
    : [
        `${absolute}.ts`,
        `${absolute}.tsx`,
        path.join(absolute, "index.ts"),
        path.join(absolute, "index.tsx"),
      ];
  for (const candidate of candidates) {
    try {
      return await realpath(candidate);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  throw new Error(`Cannot resolve UI source import: ${specifier}`);
}

/**
 * Compile only trusted, local library sources. The request supplies preset data,
 * never source text, filenames, import specifiers or executable expressions.
 */
export async function compileSourcePreview(
  slug: string,
  edits: Record<string, PresetComponentCustomization>,
  icons?: IconConfig
): Promise<SourcePreviewBundle> {
  if (!isSourcePreviewComponent(slug))
    throw new Error("Unsupported source preview component");

  edits = sourcePreviewCompileEdits(edits);
  return cachedPreview([slug, edits, icons], (readSource) =>
    buildSourcePreview(slug, edits, icons, readSource)
  );
}

async function buildSourcePreview(
  slug: string,
  edits: Record<string, PresetComponentCustomization>,
  icons: IconConfig | undefined,
  readSource: (filename: string) => Promise<string>
): Promise<SourcePreviewBundle> {
  const uiRoot = path.dirname(
    path.dirname(await realpath(require.resolve("@rlzee/ui/globals.css")))
  );
  const project = new Project({ useInMemoryFileSystem: true });
  const bundle: SourcePreviewBundle = {
    modules: {},
    preview: "",
    example: "",
    contexts: {},
    warnings: [],
    selection: previewSelectionDefinition(slug, edits[slug]),
  };
  const loading = new Map<string, string>();
  const unavailable = new Map<string, string>();

  async function load(filename: string, scenario = false): Promise<string> {
    filename = await realpath(filename);
    const relative = path.relative(uiRoot, filename).replaceAll("\\", "/");
    if (
      relative.startsWith("../") ||
      path.isAbsolute(relative) ||
      !/\.tsx?$/.test(relative)
    )
      throw new Error("Source preview imports must stay inside the UI sources");
    const id = `${scenario ? "scenario/" : ""}${relative}`;
    if (loading.has(id)) return id;
    if (loading.size >= 100)
      throw new Error("Source preview module limit reached");
    loading.set(id, filename);
    const source = project.createSourceFile(
      `/${id}`,
      await readSource(filename)
    );
    if (relative.startsWith("components/examples/")) {
      const removed = removedExampleUsages(
        source,
        edits,
        scenario ? slug : undefined
      );
      if (removed.length) {
        unavailable.set(
          id,
          `This example uses removed variant values: ${removed.join(
            ", "
          )}. Its source must be updated before it can render.`
        );
        return id;
      }
    }
    const item = Object.entries(sourcePreviewComponents).find(
      ([, item]) => item.path === relative
    );
    if (item) {
      const [componentId, componentItem] = item;
      if (icons) {
        bundle.warnings.push(
          ...updateIcons({
            sourceFile: source,
            iconLib: icons.library,
            icons: componentItem.icons,
            overrides: icons.overrides?.[componentId],
            componentId,
          })
        );
      }
      const warnings = transformPresetComponent(
        source,
        componentId,
        edits[componentId],
        edits
      );
      bundle.warnings.push(
        ...warnings.variants.map((value) => `${componentId}: ${value}`)
      );
      bundle.warnings.push(
        ...warnings.parts.map(
          (value) => `${componentId}: unsupported part ${value}`
        )
      );
      if (componentId === slug) injectScenarioConsumers(source, id, bundle);
    }
    instrumentPreviewSource(source, id, bundle);
    const imports: Record<string, string> = {};
    const iconPackages = new Map<string, unknown>(
      Object.values(ICON_LIBS).map((entry) => [entry.package, entry])
    );
    for (const declaration of [
      ...source.getImportDeclarations(),
      ...source.getExportDeclarations(),
    ]) {
      const specifier = declaration.getModuleSpecifierValue();
      if (
        !specifier ||
        (Node.isImportDeclaration(declaration) && declaration.isTypeOnly())
      )
        continue;
      if (Node.isImportDeclaration(declaration) && iconPackages.has(specifier)) {
        if (!declaration.isTypeOnly()) {
          const names =
            bundle.iconExports?.[specifier] ?? [];
          const next = new Set(names);
          for (const namedImport of declaration.getNamedImports()) {
            if (!namedImport.isTypeOnly()) next.add(namedImport.getName());
          }
          bundle.iconExports = {
            ...bundle.iconExports,
            [specifier]: [...next].sort(),
          };
        }
      }
      if (specifier.startsWith("@rlzee/ui/") || specifier.startsWith(".")) {
        imports[specifier] = await load(
          await resolveSourceImport(filename, specifier)
        );
      } else if (external(specifier)) {
        imports[specifier] = `external:${specifier}`;
      } else {
        throw new Error(`Unsupported source preview dependency: ${specifier}`);
      }
    }
    // react-jsx emits this import even when the source has no React import.
    imports["react/jsx-runtime"] = "external:react/jsx-runtime";
    imports["react"] = "external:react";
    const output = ts.transpileModule(source.getFullText(), {
      fileName: `${id}.tsx`,
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
      reportDiagnostics: true,
    });
    if (
      output.diagnostics?.some(
        (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error
      )
    )
      throw new Error("Source preview could not transpile the component");
    bundle.modules[id] = { code: output.outputText, imports };
    return id;
  }

  async function exampleEntry(examplePath: string, scenario: boolean) {
    let filename: string;
    try {
      filename = require.resolve(
        `@rlzee/ui/components/examples/ui/${examplePath}`
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "MODULE_NOT_FOUND")
        throw error;
      return {
        warning: `The registered example "${examplePath}" has no source file.`,
      };
    }
    const entry = await load(filename, scenario);
    return unavailable.has(entry)
      ? { warning: unavailable.get(entry) }
      : { entry };
  }
  bundle.scenarios = [];
  const primary = new Set(playgroundScenarios(slug).map(({ key }) => key));
  // The Creator derives axis demonstrations from the current variant list.
  // Documentation examples remain unchanged in bundle.examples.
  const axisExamples = new Set(
    [...new Set([
      ...Object.keys(bundle.selection?.axes ?? {}),
      ...Object.keys(edits[slug]?.variants ?? {}),
    ])].flatMap((axis) => [axis, `${axis}s`])
  );
  for (const { key, path: examplePath, label } of playgroundExamples(slug)) {
    if (axisExamples.has(examplePath.split("/").pop() ?? "")) continue;
    bundle.scenarios.push({
      id: key,
      label,
      primary: primary.has(key),
      ...(await exampleEntry(examplePath, true)),
    });
  }
  bundle.examples = [];
  for (const { key, path: examplePath, label } of playgroundExamples(slug)) {
    bundle.examples.push({
      id: key,
      label,
      ...(await exampleEntry(examplePath, false)),
    });
  }
  const preview = bundle.scenarios[0];
  const example = bundle.examples[0];
  bundle.preview = preview?.entry ?? "";
  bundle.example = example?.entry ?? "";
  bundle.previewWarning =
    preview?.warning ?? (!preview ? "No scenario available." : undefined);
  bundle.exampleWarning =
    example?.warning ?? (!example ? "No example available." : undefined);
  return bundle;
}

/** Documentation stays literal; Creator templates fall back from deleted values. */
function removedExampleUsages(
  source: SourceFile,
  edits: Record<string, PresetComponentCustomization>,
  selectedComponent?: string
) {
  const removed = new Set<string>();
  for (const declaration of source.getImportDeclarations()) {
    const item = Object.entries(sourcePreviewComponents).find(
      ([, item]) =>
        declaration.getModuleSpecifierValue() ===
        `@rlzee/ui/${item.path.replace(/\.tsx?$/, "")}`
    );
    if (!item) continue;
    const [componentId] = item;
    const axes = edits[componentId]?.variants;
    if (!axes) continue;
    const names = new Set(
      declaration
        .getNamedImports()
        .map((entry) => entry.getAliasNode()?.getText() ?? entry.getName())
    );
    for (const node of source.getDescendants().filter((node) =>
      Node.isJsxOpeningElement(node) || Node.isJsxSelfClosingElement(node)
    )) {
      if (
        !(
          Node.isJsxOpeningElement(node) || Node.isJsxSelfClosingElement(node)
        ) ||
        !names.has(node.getTagNameNode().getText().split(".")[0]!)
      )
        continue;
      for (const [axis, values] of Object.entries(axes)) {
        const attribute = node.getAttribute(axis);
        if (!Node.isJsxAttribute(attribute)) continue;
        const initializer = attribute.getInitializer();
        const expression = Node.isJsxExpression(initializer)
          ? initializer.getExpression()
          : initializer;
        const literal = Node.isStringLiteral(expression) ? expression.getLiteralValue() :
          expression && /^(true|false|\d+)$/.test(expression.getText()) ? expression.getText() :
            !initializer ? "true" : undefined;
        if (literal !== undefined && !values.some(({ value }) => value === literal)) {
          if (componentId === selectedComponent) {
            attribute.remove();
            continue;
          }
          removed.add(
            `${componentId}.${axis}="${literal}"`
          );
        }
      }
    }
  }
  return [...removed];
}
