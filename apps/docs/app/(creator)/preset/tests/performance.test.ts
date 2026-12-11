import assert from "node:assert/strict";
import { mkdtemp, writeFile, utimes, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createStore } from "jotai";
import { selectedComponentAtom } from "@/hooks/use-selected-component";
import { componentEditsAtom, presetBuilderAtom } from "@creator/core/state/preset-builder";
import { presetColorsAtom, selectedComponentEditAtom, updatePresetColorAtom } from "@creator/core/state/editor-selectors";
import { createSourceCache } from "@creator/features/live-preview/lib/source-cache.server";
import { sourcePreviewExternals } from "@creator/features/live-preview/lib/source-preview/load-externals";
import { sourcePreviewCompileEdits } from "@creator/features/live-preview/lib/source-preview/compile-edits";
import { GET as getWorker } from "../preview/worker/route";

test("source cache coalesces requests, isolates callers and evicts old results", async () => {
  const cached = createSourceCache<{ version: number }>(1024, 2);
  let calls = 0;
  const load = async () => ({ version: ++calls });
  const [first, second] = await Promise.all([cached("a", load), cached("a", load)]);
  assert.equal(calls, 1);
  first.version = 99;
  assert.equal(second.version, 1);
  assert.equal((await cached("a", load)).version, 1);
  await cached("b", load);
  await cached("a", load); // a is the most recently used entry.
  await cached("c", load);
  await cached("b", load);
  assert.equal(calls, 4);
});

test("oversized or failed compilations are not retained", async () => {
  const cached = createSourceCache<string>(5);
  let calls = 0;
  const load = async () => { calls++; return "too large"; };
  await cached("large", load);
  await cached("large", load);
  assert.equal(calls, 2);
  await assert.rejects(cached("retry", async () => { throw new Error("failed"); }), /failed/);
  assert.equal(await cached("retry", async () => "ok"), "ok");
});

test("source changes invalidate cached compilations in development", async () => {
  const directory = await mkdtemp(join(tmpdir(), "rlz-source-cache-"));
  const filename = join(directory, "fixture.ts");
  const cached = createSourceCache<string>();
  const load = (read: (filename: string) => Promise<string>) => read(filename);
  try {
    await writeFile(filename, "first");
    assert.equal(await cached("fixture", load), "first");
    await writeFile(filename, "second");
    const changed = new Date(Date.now() + 10_000);
    await utimes(filename, changed, changed);
    assert.equal(await cached("fixture", load), "second");
  } finally {
    await rm(filename, { force: true });
    await rmdir(directory);
  }
});

test("color edits preserve untouched rows and do not notify unrelated selectors", () => {
  const store = createStore();
  const preset = store.get(presetBuilderAtom);
  const section = preset.colors[0]!;
  const first = section.tokens[0]!;
  const other = section.tokens[1]!;
  let notifications = 0;
  const stop = store.sub(presetColorsAtom, () => { notifications++; });
  store.set(updatePresetColorAtom, section.id, first.cssVar, "light", first.light.value);
  assert.equal(notifications, 0);
  store.set(updatePresetColorAtom, section.id, first.cssVar, "light", "#123456");
  assert.equal(notifications, 1);
  assert.equal(store.get(presetColorsAtom)[0]!.tokens[1], other);
  store.set(presetBuilderAtom, { ...store.get(presetBuilderAtom), name: "Renamed" });
  assert.equal(notifications, 1);
  stop();
});

test("the selected component editor does not observe edits to another component", () => {
  const store = createStore();
  store.set(selectedComponentAtom, {
    id: "/docs/components/button", name: "Button", section: "Components",
    description: "",
  });
  const edit = { props: { disabled: "false" } };
  store.set(componentEditsAtom, { button: edit });
  let notifications = 0;
  const stop = store.sub(selectedComponentEditAtom, () => { notifications++; });
  store.set(componentEditsAtom, { button: edit, badge: { partClasses: { Root: "p-8" } } });
  assert.equal(notifications, 0);
  assert.equal(store.get(selectedComponentEditAtom), edit);
  stop();
});

test("a basic source bundle does not load charts or the complete Base UI host", async () => {
  const dependencies = await sourcePreviewExternals({
    preview: "button", example: "button", contexts: {}, warnings: [],
    modules: { button: { code: "", imports: {
      react: "external:react",
      icons: "external:lucide-react",
      merge: "external:@base-ui/react/merge-props",
    } } },
  });
  assert.ok(dependencies["lucide-react"]);
  assert.ok(dependencies["@base-ui/react/merge-props"]);
  assert.equal(Object.hasOwn(dependencies, "recharts"), false);
  assert.equal(Object.hasOwn(dependencies, "@base-ui/react/dialog"), false);
  assert.ok(Object.keys(dependencies["lucide-react"] as object).length < 100);
});

test("runtime-only properties do not invalidate source compilations", () => {
  assert.deepEqual(sourcePreviewCompileEdits({
    button: { props: { disabled: "true", loading: "false" } },
  }), {});
  assert.deepEqual(sourcePreviewCompileEdits({
    button: {
      props: { disabled: "true", variant: "outline" },
      variants: { variant: [{ value: "outline" }] },
    },
  }), {
    button: {
      props: { variant: "outline" },
      variants: { variant: [{ value: "outline" }] },
    },
  });
});

test("the static CSS worker is executable JavaScript, not a raw TypeScript asset", async () => {
  const response = await getWorker();
  assert.match(response.headers.get("Content-Type")!, /javascript/);
  const code = await response.text();
  assert.match(code, /onmessage/);
  assert.doesNotThrow(() => new Function(code));
  assert.ok(code.length < 500_000, "The compiler stays in one bounded worker asset");
});
