import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { Project } from "ts-morph";
import type { PresetComponentCustomization } from "@rlz/registry";
import { transformPresetComponent } from "@rlz/preset-transform";
import { isSourcePreviewComponent, sourcePreviewComponents } from "./source-preview/catalog";

export type GeneratedComponentSource = {
  slug: string;
  path: string;
  fileName: string;
  code: string;
  warnings: string[];
};

/** The installer's preset transform, with no preview instrumentation or execution. */
export async function generateComponentSource(
  slug: string,
  edit?: PresetComponentCustomization,
  componentEdits?: Record<string, PresetComponentCustomization>
): Promise<GeneratedComponentSource> {
  if (!isSourcePreviewComponent(slug)) throw new Error("Unsupported component");
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const root = path.dirname(path.dirname(await realpath(require.resolve("@rlz/ui/globals.css"))));
  const item = sourcePreviewComponents[slug]!;
  const filename = await realpath(path.join(root, item.path));
  const relative = path.relative(root, filename);
  if (relative.startsWith("..") || path.isAbsolute(relative) || !/\.tsx?$/.test(relative))
    throw new Error("Component sources must stay inside the registry");
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    `/${slug}.tsx`, await readFile(filename, "utf8")
  );
  const result = transformPresetComponent(source, slug, edit, componentEdits);
  return {
    slug,
    path: relative.replaceAll("\\", "/"),
    fileName: path.basename(filename),
    code: source.getFullText(),
    warnings: [
      ...result.variants.map((warning) => `Variant change not applied: ${warning}`),
      ...result.parts.map((part) => `Part classes not applied: ${part}`),
    ],
  };
}
