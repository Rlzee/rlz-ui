import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { creatorDraftContentAtom, restoreCreatorDraftAtom } from "@creator/features/draft/state/creator-draft";
import {
  presetBuilderAtom,
  componentEditsAtom,
  resetPresetAtom,
  importCreatorPresetAtom,
  resetComponentEditsAtom,
  resetSectionAtom,
} from "@creator/core/state/preset-builder";
import { selectedStyleGroupAtom, styleGroupsAtom } from "@creator/features/style-groups/state/style-group-state";
import { animationSettingsAtom } from "@creator/features/animation/state/animation-state";
import { DEFAULT_ANIMATION } from "@creator/features/animation/lib/animation-model";
import {
  HISTORY_LIMIT,
  creatorHistoryEntriesAtom,
  creatorHistoryDiffAtom,
  creatorHistoryDiffEntryIdAtom,
  canUndoCreatorAtom,
  canRedoCreatorAtom,
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
  restoreCreatorHistoryEntryAtom,
} from "@creator/features/history/state/creator-history";
import { creatorDiffBaselineAtom } from "@creator/features/history/state/creator-diff";

function fixture() {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(startCreatorHistoryAtom, 1000);
  let now = 1_000;
  const unsubscribe = store.sub(creatorDraftContentAtom, () => {
    store.set(recordCreatorHistoryAtom, now);
  });
  const rename = (name: string, elapsed = 1_000) => {
    now += elapsed;
    store.set(presetBuilderAtom, (preset) => ({ ...preset, name }));
  };
  return { store, rename, unsubscribe };
}

test("undo/redo restores edits and a new edit discards the redo branch", () => {
  const { store, rename } = fixture();
  const baseline = store.get(creatorDraftContentAtom);
  assert.equal(store.get(canUndoCreatorAtom), false);
  store.set(undoCreatorAtom);
  rename("First");
  rename("Second");
  store.set(undoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, "First");
  assert.equal(store.get(canRedoCreatorAtom), true);
  store.set(redoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, "Second");
  store.set(undoCreatorAtom);
  rename("New branch");
  assert.equal(store.get(canRedoCreatorAtom), false);
  store.set(redoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, "New branch");
  store.set(undoCreatorAtom);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), baseline);
  assert.equal(store.get(canUndoCreatorAtom), false);
});

test("typing and slider updates merge, but separate properties and pauses do not", () => {
  const { store, rename } = fixture();
  const original = store.get(presetBuilderAtom).name;
  rename("T", 10);
  rename("Th", 10);
  rename("Theme", 10);
  store.set(undoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, original);
  store.set(redoCreatorAtom);
  rename("Theme paused", 600);
  store.set(presetBuilderAtom, (preset) => ({ ...preset, description: "Separate" }));
  store.set(undoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, "Theme paused");
  store.set(undoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, "Theme");
});

test("reset is one undoable transaction restoring components, groups and animations", () => {
  const { store } = fixture();
  store.set(componentEditsAtom, {
    button: { partClasses: { Root: "rounded-full" } },
  });
  store.set(styleGroupsAtom, (groups) => [
    ...groups,
    { id: "custom", name: "Custom", members: [], values: {} },
  ]);
  store.set(animationSettingsAtom, {
    '["dialog","Popup","enter"]': {
      mode: "custom",
      animation: structuredClone(DEFAULT_ANIMATION),
    },
  });
  const edited = store.get(creatorDraftContentAtom);
  store.set(resetPresetAtom);
  const reset = store.get(creatorDraftContentAtom);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), edited);
  store.set(redoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), reset);
});

test("imports are undoable, and starting history after resume keeps the saved baseline", () => {
  const { store } = fixture();
  const baseline = store.get(creatorDraftContentAtom);
  store.set(importCreatorPresetAtom, {
    ...baseline.preset,
    name: "Imported",
    components: { button: { partClasses: { Root: "p-8" } } },
  });
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), baseline);
  store.set(restoreCreatorDraftAtom, { ...baseline, preset: { ...baseline.preset, name: "Resumed" } });
  store.set(startCreatorHistoryAtom);
  assert.equal(store.get(canUndoCreatorAtom), false);
  assert.equal(store.get(canRedoCreatorAtom), false);
});

test("no-op writes do not create history and snapshots are bounded", () => {
  const { store, rename } = fixture();
  store.set(presetBuilderAtom, (preset) => ({ ...preset }));
  assert.equal(store.get(canUndoCreatorAtom), false);
  for (let index = 0; index < HISTORY_LIMIT + 10; index++) rename(`Theme ${index}`);
  let undos = 0;
  while (store.get(canUndoCreatorAtom)) {
    store.set(undoCreatorAtom);
    undos++;
    assert.ok(undos <= HISTORY_LIMIT);
  }
  assert.equal(undos, HISTORY_LIMIT);
  assert.equal(store.get(presetBuilderAtom).name, "Theme 9");
});

test("history exposes named, timed metadata without snapshots and ignores selection changes", () => {
  const { store, rename } = fixture();
  const initial = store.get(creatorHistoryEntriesAtom);
  assert.equal(initial.length, 1);
  assert.equal(initial[0]?.title, "Session started");
  assert.equal(initial[0]?.timestamp, 1000);
  assert.equal(initial[0]?.status, "current");
  assert.equal("content" in initial[0]!, false);
  store.set(selectedStyleGroupAtom, "another-group");
  assert.deepEqual(store.get(creatorHistoryEntriesAtom), initial);
  rename("My theme");
  const entries = store.get(creatorHistoryEntriesAtom);
  assert.equal(entries[0]?.title, "Preset renamed");
  assert.equal(entries[0]?.timestamp, 2000);
  assert.equal(entries[0]?.status, "current");
  assert.equal(entries[1]?.status, "applied");
});

test("grouped edits update one entry's final label and time, keeping its stable id", () => {
  const { store, rename } = fixture();
  const original = store.get(presetBuilderAtom).name;
  rename("T", 10);
  const id = store.get(creatorHistoryEntriesAtom)[0]!.id;
  rename("Th", 10);
  rename("Theme", 10);
  const entries = store.get(creatorHistoryEntriesAtom);
  assert.equal(entries.length, 2);
  assert.equal(entries[0]?.id, id);
  assert.equal(entries[0]?.timestamp, 1030);
  assert.equal(entries[0]?.detail, `${original} → Theme`);
});

test("undo/redo moves the current marker without creating fake actions or changing their time", () => {
  const { store, rename } = fixture();
  rename("First");
  rename("Second");
  const before = store.get(creatorHistoryEntriesAtom);
  store.set(undoCreatorAtom);
  const undone = store.get(creatorHistoryEntriesAtom);
  assert.equal(undone.length, before.length);
  assert.equal(undone[0]?.status, "undone");
  assert.equal(undone[0]?.timestamp, before[0]?.timestamp);
  assert.equal(undone[1]?.status, "current");
  store.set(redoCreatorAtom);
  assert.deepEqual(store.get(creatorHistoryEntriesAtom), before);
  store.set(undoCreatorAtom);
  rename("New branch");
  const branched = store.get(creatorHistoryEntriesAtom);
  assert.equal(branched.some((entry) => entry.status === "undone"), false);
  assert.equal(branched.some((entry) => entry.id === before[0]?.id), false);
  assert.ok(branched[0]!.id > before[0]!.id);
});

test("compound import, JSON and reset actions have exact names; no-op hints do not leak", () => {
  const { store, rename } = fixture();
  store.set(resetComponentEditsAtom, "button");
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 1);
  rename("Renamed");
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.title, "Preset renamed");
  store.set(importCreatorPresetAtom, {
    ...store.get(presetBuilderAtom),
    name: "Imported",
  });
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.title, "Preset imported");
  store.set(importCreatorPresetAtom, {
    ...store.get(presetBuilderAtom),
    name: "JSON theme",
  }, "json");
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.title, "Preset JSON applied");
  store.set(resetSectionAtom, "info");
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.title, "Section reset");
  store.set(resetPresetAtom);
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.title, "Preset reset");
});

test("colors, components, groups and animations receive readable action labels", () => {
  const { store } = fixture();
  store.set(presetBuilderAtom, (preset) => {
    const next = structuredClone(preset);
    next.colors[0]!.tokens[0]!.light.value = "#123456";
    return next;
  });
  let entry = store.get(creatorHistoryEntriesAtom)[0]!;
  assert.equal(entry.title, "Color updated");
  assert.match(entry.detail, /Light/);
  store.set(componentEditsAtom, { button: { partClasses: { Root: "p-8" } } });
  entry = store.get(creatorHistoryEntriesAtom)[0]!;
  assert.equal(entry.title, "Component updated");
  assert.equal(entry.detail, "button");
  store.set(styleGroupsAtom, (groups) => [
    ...groups,
    { id: "custom", name: "My group", members: [], values: {} },
  ]);
  entry = store.get(creatorHistoryEntriesAtom)[0]!;
  assert.equal(entry.title, "Style group created");
  assert.equal(entry.detail, "My group");
  store.set(animationSettingsAtom, {
    '["dialog","Popup","enter"]': { mode: "custom", animation: structuredClone(DEFAULT_ANIMATION) },
  });
  entry = store.get(creatorHistoryEntriesAtom)[0]!;
  assert.equal(entry.title, "Animation updated");
  assert.equal(entry.detail, "dialog · Popup · enter");
});

test("metadata stays bounded with undo snapshots and is cleared for a new session", () => {
  const { store, rename } = fixture();
  for (let index = 0; index < HISTORY_LIMIT + 10; index++) rename(`Theme ${index}`);
  const entries = store.get(creatorHistoryEntriesAtom);
  assert.equal(entries.length, HISTORY_LIMIT + 1);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
  assert.equal(entries.some((entry) => entry.kind === "session"), false);
  store.set(startCreatorHistoryAtom, 500_000);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 1);
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.timestamp, 500_000);
});

test("viewing an action compares only that step, without moving the undo cursor or altering the draft", () => {
  const { store, rename } = fixture();
  const original = store.get(presetBuilderAtom).name;
  rename("First");
  const firstId = store.get(creatorHistoryEntriesAtom)[0]!.id;
  rename("Second");
  const secondId = store.get(creatorHistoryEntriesAtom)[0]!.id;
  const before = store.get(creatorDraftContentAtom);
  const metadata = store.get(creatorHistoryEntriesAtom);
  store.set(creatorHistoryDiffEntryIdAtom, firstId);
  assert.equal(store.get(creatorHistoryDiffAtom)?.before.preset.name, original);
  assert.equal(store.get(creatorHistoryDiffAtom)?.after.preset.name, "First");
  assert.equal(store.get(creatorDraftContentAtom), before);
  assert.deepEqual(store.get(creatorHistoryEntriesAtom), metadata);
  store.set(undoCreatorAtom);
  store.set(creatorHistoryDiffEntryIdAtom, secondId);
  assert.equal(store.get(creatorHistoryDiffAtom)?.before.preset.name, "First");
  assert.equal(store.get(creatorHistoryDiffAtom)?.after.preset.name, "Second");
  assert.equal(store.get(presetBuilderAtom).name, "First");
  assert.equal(store.get(canRedoCreatorAtom), true);
  rename("New branch");
  assert.equal(store.get(creatorHistoryDiffAtom), null);
});

test("the earliest retained action cannot fabricate a before state after history truncation", () => {
  const { store, rename } = fixture();
  for (let index = 0; index < HISTORY_LIMIT + 10; index++) rename(`Theme ${index}`);
  const entries = store.get(creatorHistoryEntriesAtom);
  assert.equal(entries.at(-1)?.canViewDiff, false);
  assert.equal(entries[0]?.canViewDiff, true);
  store.set(creatorHistoryDiffEntryIdAtom, entries.at(-1)!.id);
  assert.equal(store.get(creatorHistoryDiffAtom), null);
  store.set(creatorHistoryDiffEntryIdAtom, entries[0]!.id);
  assert.equal(store.get(creatorHistoryDiffAtom)?.before.preset.name, `Theme ${HISTORY_LIMIT + 8}`);
  store.set(startCreatorHistoryAtom);
  assert.equal(store.get(creatorHistoryDiffEntryIdAtom), null);
});

test("restoring a version creates one explicit undoable step and keeps the original comparison", () => {
  const { store, rename } = fixture();
  const baseline = store.get(creatorDiffBaselineAtom);
  rename("First");
  const target = store.get(creatorHistoryEntriesAtom)[0]!;
  const first = store.get(creatorDraftContentAtom);
  rename("Second");
  const second = store.get(creatorDraftContentAtom);
  const previous = store.get(creatorHistoryEntriesAtom);
  store.set(creatorHistoryDiffEntryIdAtom, target.id);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, target.id, 10_000), true);
  const entries = store.get(creatorHistoryEntriesAtom);
  assert.equal(entries.length, previous.length + 1);
  assert.equal(entries[0]?.kind, "restore");
  assert.equal(entries[0]?.title, "Version restored");
  assert.equal(entries[0]?.timestamp, 10_000);
  assert.ok(entries[0]!.id > previous[0]!.id);
  assert.equal(entries[0]?.canRestore, false);
  assert.equal(entries.find((entry) => entry.id === target.id)?.canRestore, false);
  assert.deepEqual(store.get(creatorDraftContentAtom), first);
  assert.equal(store.get(creatorDiffBaselineAtom), baseline);
  assert.equal(store.get(creatorHistoryDiffEntryIdAtom), null);
  assert.ok(previous.every((old) => entries.some((entry) => entry.id === old.id)));
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), second);
  store.set(redoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), first);
  rename("After restoring", 10);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), first, "Subsequent typing must not merge with restoration");
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), second);
});

test("restoration applies the complete snapshot including components, groups and animations", () => {
  const { store, rename } = fixture();
  rename("Complete version");
  store.set(componentEditsAtom, { button: { partClasses: { Root: "p-8" } } });
  store.set(styleGroupsAtom, (groups) => [
    ...groups,
    { id: "custom", name: "Saved group", members: [], values: { radius: "full" } },
  ]);
  store.set(animationSettingsAtom, {
    '["dialog","Popup","enter"]': { mode: "custom", animation: structuredClone(DEFAULT_ANIMATION) },
  });
  const target = store.get(creatorHistoryEntriesAtom)[0]!;
  const complete = store.get(creatorDraftContentAtom);
  store.set(resetPresetAtom);
  const reset = store.get(creatorDraftContentAtom);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, target.id), true);
  assert.deepEqual(store.get(creatorDraftContentAtom), complete);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), reset);
});

test("restoring an undone version starts a new branch while preserving applied history", () => {
  const { store, rename } = fixture();
  rename("First");
  const firstId = store.get(creatorHistoryEntriesAtom)[0]!.id;
  rename("Second");
  const secondId = store.get(creatorHistoryEntriesAtom)[0]!.id;
  rename("Third");
  store.set(undoCreatorAtom);
  store.set(undoCreatorAtom);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, secondId), true);
  assert.equal(store.get(presetBuilderAtom).name, "Second");
  assert.equal(store.get(canRedoCreatorAtom), false);
  assert.ok(store.get(creatorHistoryEntriesAtom).some((entry) => entry.id === firstId));
  assert.equal(store.get(creatorHistoryEntriesAtom).some((entry) => entry.status === "undone"), false);
  store.set(undoCreatorAtom);
  assert.equal(store.get(presetBuilderAtom).name, "First");
});

test("current, identical and unavailable versions cannot create duplicate or stale restores", () => {
  const { store, rename } = fixture();
  const original = store.get(presetBuilderAtom).name;
  rename("Changed");
  rename(original);
  const entries = store.get(creatorHistoryEntriesAtom);
  const current = store.get(creatorDraftContentAtom);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, entries[0]!.id), false);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, entries.at(-1)!.id), false);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, -100), false);
  assert.equal(store.get(creatorDraftContentAtom), current);
  assert.deepEqual(store.get(creatorHistoryEntriesAtom), entries);
});

test("the oldest retained snapshot can still be restored without a predecessor and within the history limit", () => {
  const { store, rename } = fixture();
  const baseline = store.get(creatorDiffBaselineAtom);
  for (let index = 0; index < HISTORY_LIMIT + 10; index++) rename(`Theme ${index}`);
  const oldest = store.get(creatorHistoryEntriesAtom).at(-1)!;
  assert.equal(oldest.canViewDiff, false);
  assert.equal(oldest.canRestore, true);
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, oldest.id), true);
  assert.equal(store.get(presetBuilderAtom).name, "Theme 9");
  assert.equal(store.get(creatorHistoryEntriesAtom).length, HISTORY_LIMIT + 1);
  assert.equal(store.get(creatorDiffBaselineAtom), baseline);
});
