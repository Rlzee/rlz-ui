import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";
import { test } from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));

async function sourceFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((entry) => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? sourceFiles(path) : [path];
      })
    )
  )
    .flat()
    .filter((path) => /\.(ts|tsx)$/.test(path));
}

test("Creator keeps implementation in features, core, workspace and shared rather than retired technical folders", async () => {
  const files = await sourceFiles(root);
  for (const path of files) {
    const name = relative(root, path).replaceAll("\\", "/");
    assert.doesNotMatch(name, /^(components|hooks|lib|state)\//, name);
    const source = await readFile(path, "utf8");
    assert.doesNotMatch(
      source,
      /(?:from\s*|import\s*\()["'](?:@\/app\/\(creator\)\/preset\/|\.\.\/)(?:lib|state|components|hooks)\/(?:simple-creator|simple-palette|preset-builder|creator-draft)/,
      name
    );
  }
});

test("Creator page URLs remain adapters to the reorganized implementation", async () => {
  const routes = {
    "create/page.tsx": "@creator/workspace/components/preset-workspace",
    "preview/page.tsx":
      "@creator/features/live-preview/components/playground-canvas",
    "preview/source/compile/route.ts":
      "@creator/features/live-preview/lib/source-preview/compile.server",
    "preview/source/code/route.ts":
      "@creator/features/export/lib/generated-source.server",
    "preview/worker/route.ts":
      "features/live-preview/lib/playground-css.worker.ts",
  };
  for (const [path, dependency] of Object.entries(routes)) {
    assert.ok(
      (await readFile(join(root, path), "utf8")).includes(dependency),
      path
    );
  }
});
