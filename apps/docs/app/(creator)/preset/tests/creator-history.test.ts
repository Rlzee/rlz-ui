import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { creatorDraftContentAtom, restoreCreatorDraftAtom } from "../state/creator-draft";
import {
  presetBuilderAtom,
  componentEditsAtom,
  resetPresetAtom,
  importCreatorPresetAtom,
} from "../state/preset-builder";
import { styleGroupsAtom } from "../state/style-group-state";
import { animationSettingsAtom } from "../state/animation-state";
import { DEFAULT_ANIMATION } from "../lib/animation-model";
import {
  HISTORY_LIMIT,
  canUndoCreatorAtom,
  canRedoCreatorAtom,
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "../state/creator-history";

function fixture() {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(startCreatorHistoryAtom);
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
