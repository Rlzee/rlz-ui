import { build } from "esbuild";
import { join } from "node:path";

export const dynamic = "force-static";
export const runtime = "nodejs";

/**
 * Next 16 Turbopack treats new URL("worker.ts", import.meta.url) as a raw asset.
 * Produce a self-contained browser module once at build time instead. No draft
 * data or request inputs participate in this compilation.
 */
export async function GET() {
  const result = await build({
    entryPoints: [join(process.cwd(), "app/(creator)/preset/features/live-preview/lib/playground-css.worker.ts")],
    absWorkingDir: process.cwd(),
    bundle: true,
    platform: "browser",
    format: "esm",
    target: "es2020",
    minify: true,
    write: false,
    legalComments: "inline",
  });
  return new Response(result.outputFiles[0]!.text, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
