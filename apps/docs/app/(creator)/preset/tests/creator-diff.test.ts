import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { creatorDiffSections, diffBlocks, diffJson, diffLines } from "@creator/features/history/lib/creator-diff";
import { creatorDraftContentAtom, restoreCreatorDraftAtom } from "@creator/features/draft/state/creator-draft";
import { creatorDiffBaselineAtom } from "@creator/features/history/state/creator-diff";
import { HISTORY_LIMIT, recordCreatorHistoryAtom, startCreatorHistoryAtom, undoCreatorAtom, redoCreatorAtom } from "@creator/features/history/state/creator-history";
import { componentEditsAtom, importCreatorPresetAtom, presetBuilderAtom, resetPresetAtom } from "@creator/core/state/preset-builder";
import { styleGroupsAtom } from "@creator/features/style-groups/state/style-group-state";
import { animationSettingsAtom } from "@creator/features/animation/state/animation-state";
import { DEFAULT_ANIMATION } from "@creator/features/animation/lib/animation-model";

function fixture() {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(startCreatorHistoryAtom);
  let now = 0;
  store.sub(creatorDraftContentAtom, () => {
    store.set(recordCreatorHistoryAtom, now += 1000);
  });
  const baseline = store.get(creatorDiffBaselineAtom)!;
  const sections = () => creatorDiffSections(baseline, store.get(creatorDraftContentAtom));
  return { store, baseline, sections };
}

test("line diff aligns replacements, additions, removals and line numbers", () => {
  const rows = diffLines("one\nold\nthree", "one\nnew\nextra\nthree");
  assert.deepEqual(rows, [
    { kind: "equal", before: { number: 1, text: "one" }, after: { number: 1, text: "one" } },
    { kind: "change", before: { number: 2, text: "old" }, after: { number: 2, text: "new" } },
    { kind: "change", before: undefined, after: { number: 3, text: "extra" } },
    { kind: "equal", before: { number: 3, text: "three" }, after: { number: 4, text: "three" } },
  ]);
  assert.deepEqual(diffLines("", ""), []);
  assert.equal(diffLines("", "new")[0]?.before, undefined);
  assert.equal(diffLines("old", "")[0]?.after, undefined);
});

test("unchanged context can be collapsed and expanded without dropping lines", () => {
  const before = Array.from({ length: 30 }, (_, index) => `line ${index}`).join("\n");
  const after = before.replace("line 15\n", "changed\n");
  const rows = diffLines(before, after);
  const blocks = diffBlocks(rows);
  assert.equal(blocks.filter((block) => block.kind === "context").length, 2);
  assert.deepEqual(blocks.flatMap((block) => block.rows), rows);
  assert.equal(blocks.filter((block) => block.kind === "rows").flatMap((block) => block.rows).length, 7);
});

test("repeated lines and disjoint changes reconstruct both original documents", () => {
  const documents = [
    "",
    "a",
    "a\na\nb",
    "a\nb\na",
    "a\n\nb\n",
    "start\nold\nsame\nold\nend",
    "start\nnew\nsame\nnew\nend",
  ];
  for (const before of documents) {
    for (const after of documents) {
      const rows = diffLines(before, after);
      assert.equal(rows.flatMap((row) => row.before ? [row.before.text] : []).join("\n"), before);
      assert.equal(rows.flatMap((row) => row.after ? [row.after.text] : []).join("\n"), after);
      for (const row of rows.filter((row) => row.kind === "equal"))
        assert.equal(row.before?.text, row.after?.text);
    }
  }
});

test("large completely different imports use a bounded diff without losing data", () => {
  const before = Array.from({ length: 1500 }, (_, index) => `old ${index}`).join("\n");
  const after = Array.from({ length: 1500 }, (_, index) => `new ${index}`).join("\n");
  const rows = diffLines(before, after);
  assert.equal(rows.length, 1500);
  assert.equal(rows.at(-1)?.before?.number, 1500);
  assert.equal(rows.at(-1)?.after?.number, 1500);
});

test("object key order and fresh registry identities are not design changes", () => {
  assert.equal(diffJson({ z: 1, a: { d: 2, b: 3 } }), diffJson({ a: { b: 3, d: 2 }, z: 1 }));
  const { store, sections } = fixture();
  store.set(resetPresetAtom);
  assert.deepEqual(sections(), []);
});

test("live changes disappear on undo and reappear on redo against a fixed baseline", () => {
  const { store, baseline, sections } = fixture();
  store.set(presetBuilderAtom, (preset) => ({ ...preset, name: "Changed" }));
  assert.equal(sections()[0]?.id, "info");
  assert.equal(sections()[0]?.added, 1);
  assert.equal(sections()[0]?.removed, 1);
  store.set(undoCreatorAtom);
  assert.deepEqual(sections(), []);
  store.set(redoCreatorAtom);
  assert.equal(sections().length, 1);
  for (let index = 0; index <= HISTORY_LIMIT; index++)
    store.set(presetBuilderAtom, (preset) => ({ ...preset, name: `Theme ${index}` }));
  assert.equal(store.get(creatorDiffBaselineAtom), baseline);
});

test("imports preserve baseline; resuming starts a fresh comparison", () => {
  const { store, baseline, sections } = fixture();
  store.set(importCreatorPresetAtom, { ...baseline.preset, name: "Imported" });
  assert.equal(sections()[0]?.id, "info");
  assert.equal(store.get(creatorDiffBaselineAtom), baseline);
  const resumed = store.get(creatorDraftContentAtom);
  store.set(restoreCreatorDraftAtom, resumed);
  store.set(startCreatorHistoryAtom);
  assert.deepEqual(creatorDiffSections(store.get(creatorDiffBaselineAtom)!, resumed), []);
});

test("all editable draft sections are represented, including new and removed components", () => {
  const { store, baseline, sections } = fixture();
  const updated = structuredClone(baseline.preset);
  updated.colors[0]!.tokens[0]!.light.value = "#123456";
  updated.base.layout.radius = 2;
  store.set(presetBuilderAtom, updated);
  store.set(componentEditsAtom, { button: { partClasses: { Root: "p-8" } } });
  store.set(styleGroupsAtom, (groups) => [...groups, { id: "custom", name: "Custom", members: [], values: {} }]);
  store.set(animationSettingsAtom, {
    '["dialog","Popup","enter"]': { mode: "custom", animation: structuredClone(DEFAULT_ANIMATION) },
  });
  assert.deepEqual(sections().map((section) => section.id), ["colors", "base", "component:button", "groups", "animations"]);
  const changed = store.get(creatorDraftContentAtom);
  const removed = creatorDiffSections(changed, baseline).find((section) => section.id === "component:button")!;
  assert.equal(removed.added, 0);
  assert.ok(removed.removed > 0);
});
