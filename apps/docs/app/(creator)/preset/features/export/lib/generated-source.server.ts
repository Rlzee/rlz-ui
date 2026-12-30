import { realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { Project } from "ts-morph";
import {
  type IconConfig,
  type PresetComponentCustomization,
} from "@rlzee/registry";
import { transformPresetComponent, updateIcons } from "@rlzee/preset-transform";
// Also exercised by the CLI parity test outside the docs TypeScript config.
import { isSourcePreviewComponent, sourcePreviewComponents } from "../../live-preview/lib/source-preview/catalog";
import { createSourceCache } from "../../live-preview/lib/source-cache.server";

export type GeneratedComponentSource = {
  slug: string;
  path: string;
  fileName: string;
  code: string;
  warnings: string[];
};
const cachedSource = createSourceCache<GeneratedComponentSource>(2 * 1024 * 1024, 20);

/** The installer's preset transform, with no preview instrumentation or execution. */
export async function generateComponentSource(
  slug: string,
  edit?: PresetComponentCustomization,
  componentEdits?: Record<string, PresetComponentCustomization>,
  icons?: IconConfig
): Promise<GeneratedComponentSource> {
  if (!isSourcePreviewComponent(slug)) throw new Error("Unsupported component");
  return cachedSource([slug, edit, componentEdits, icons], (readSource) =>
    buildComponentSource(slug, edit, componentEdits, icons, readSource)
  );
}

async function buildComponentSource(
  slug: string,
  edit: PresetComponentCustomization | undefined,
  componentEdits: Record<string, PresetComponentCustomization> | undefined,
  icons: IconConfig | undefined,
  readSource: (filename: string) => Promise<string>
): Promise<GeneratedComponentSource> {
  const require = createRequire(path.join(process.cwd(), "package.json"));
  const root = path.dirname(path.dirname(await realpath(require.resolve("@rlzee/ui/globals.css"))));
  const item = sourcePreviewComponents[slug]!;
  const filename = await realpath(path.join(root, item.path));
  const relative = path.relative(root, filename);
  if (relative.startsWith("..") || path.isAbsolute(relative) || !/\.tsx?$/.test(relative))
    throw new Error("Component sources must stay inside the registry");
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    `/${slug}.tsx`, await readSource(filename)
  );
  const iconWarnings = icons
    ? updateIcons({
        sourceFile: source,
        iconLib: icons.library,
        icons: item.icons,
        overrides: icons.overrides?.[slug],
        componentId: slug,
      })
    : [];
  const result = transformPresetComponent(source, slug, edit, componentEdits);
  return {
    slug,
    path: relative.replaceAll("\\", "/"),
    fileName: path.basename(filename),
    code: source.getFullText(),
    warnings: [
      ...iconWarnings,
      ...result.variants.map((warning) => `Variant change not applied: ${warning}`),
      ...result.parts.map((part) => `Part classes not applied: ${part}`),
    ],
  };
}
