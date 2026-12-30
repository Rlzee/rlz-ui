import assert from "node:assert/strict";
import { readdir, realpath, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { Project } from "ts-morph";
import {
  ComponentIconsSchema,
  equivalentCatalogIcon,
  isKnownIconExport,
  type IconLib,
} from "@rlzee/registry";
import {
  sourcePreviewComponents,
} from "@creator/features/live-preview/lib/source-preview/catalog";

const ICON_PACKAGES: Record<string, IconLib> = {
  "lucide-react": "lucide",
  "@tabler/icons-react": "tabler",
};

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((entry) => {
        const filename = path.join(directory, entry.name);
        return entry.isDirectory()
          ? sourceFiles(filename)
          : /\.(ts|tsx)$/.test(filename)
          ? [filename]
          : [];
      })
    )
  ).flat();
}

function normalize(filename: string) {
  return filename.replaceAll("\\", "/");
}

test("registry component metadata matches the icon imports and usage in its source", async () => {
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const uiRoot = path.dirname(
    path.dirname(await realpath(require.resolve("@rlzee/ui/globals.css")))
  );
  const declaredByPath = new Map(
    Object.entries(sourcePreviewComponents).map(([slug, item]) => [
      normalize(item.path),
      { slug, item },
    ])
  );
  const errors: string[] = [];

  for (const folder of ["components/ui", "components/base"]) {
    for (const filename of await sourceFiles(path.join(uiRoot, folder))) {
      const relative = normalize(path.relative(uiRoot, filename));
      const text = await readFile(filename, "utf8");
      const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
        `/${relative}`,
        text
      );
      const imports: {
        library: IconLib;
        exportName: string;
        localName: string;
      }[] = [];
      const importTexts: string[] = [];
      for (const declaration of source.getImportDeclarations()) {
        const library = ICON_PACKAGES[declaration.getModuleSpecifierValue()];
        if (!library || declaration.isTypeOnly()) continue;
        importTexts.push(declaration.getFullText());
        if (declaration.getDefaultImport() || declaration.getNamespaceImport())
          errors.push(`${relative}: unsupported default or namespace icon import`);
        for (const named of declaration.getNamedImports()) {
          if (named.isTypeOnly()) continue;
          imports.push({
            library,
            exportName: named.getName(),
            localName: named.getAliasNode()?.getText() ?? named.getName(),
          });
        }
      }
      if (imports.length === 0) continue;

      const declared = declaredByPath.get(relative);
      if (!declared) {
        errors.push(`${relative}: icon-importing component is not declared in the registry`);
        continue;
      }
      const { slug, item } = declared;
      const icons = item.icons ?? [];
      if (!ComponentIconsSchema.safeParse(icons).success)
        errors.push(`${slug}: invalid icon metadata`);
      if (icons.length === 0)
        errors.push(`${slug}: source imports icons but metadata declares none`);

      for (const imported of imports) {
        if (
          !icons.some(
            (icon) => icon.libraries[imported.library] === imported.exportName
          )
        )
          errors.push(
            `${slug}: source imports "${imported.exportName}" from ${imported.library} but metadata does not declare it`
          );
      }

      const withoutImports = importTexts.reduce(
        (code, importText) => code.replace(importText, ""),
        source.getFullText()
      );
      for (const icon of icons) {
        const matchingImport = imports.find(
          (imported) =>
            icon.libraries[imported.library] === imported.exportName
        );
        if (!matchingImport) {
          errors.push(
            `${slug}: declared icon "${icon.name}" is not imported by the component source`
          );
          continue;
        }
        if (
          !new RegExp(`\\b${matchingImport.localName}\\b`).test(withoutImports)
        )
          errors.push(
            `${slug}: declared icon "${icon.name}" is imported but never used`
          );

        for (const [library, exportName] of Object.entries(icon.libraries)) {
          if (
            exportName &&
            !isKnownIconExport(library as IconLib, exportName)
          )
            errors.push(
              `${slug}: declared ${library} export "${exportName}" is not in the icon catalog`
            );
        }
        if (icon.libraries.lucide && icon.libraries.tabler) {
          const toTabler = equivalentCatalogIcon(
            "lucide",
            icon.libraries.lucide,
            "tabler"
          );
          const toLucide = equivalentCatalogIcon(
            "tabler",
            icon.libraries.tabler,
            "lucide"
          );
          if (
            toTabler !== icon.libraries.tabler ||
            toLucide !== icon.libraries.lucide
          )
            errors.push(
              `${slug}: mapping ${icon.libraries.lucide} <-> ${icon.libraries.tabler} is not a verified catalog equivalent`
            );
        }
      }
    }
  }

  assert.deepEqual(errors, []);
});
