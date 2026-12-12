import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { cn } from "@rlz/ui/lib/cn";
import {
  componentEditsAtom,
  presetBuilderAtom,
  resetPresetAtom,
  DRAFT_NAME,
} from "@creator/core/state/preset-builder";
import { animationSettingsAtom } from "@creator/features/animation/state/animation-state";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import {
  creatorHistoryEntriesAtom,
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";
import { generateSimplePaletteAtom } from "@creator/features/colors/state/palette-actions";
import {
  paletteLocksAtom,
  setPaletteLockAtom,
} from "@creator/features/colors/state/palette-controls";
import {
  applyTypographyScaleAtom,
  applyVisualStyleAtom,
} from "@creator/features/foundations/state/design-actions";
import {
  borderStyleMembers,
  surfaceBordersAreOriginal,
  typographyMembers,
} from "@creator/features/foundations/lib/style-recipes";
import { simplePropertyIsOriginal } from "@creator/features/components/lib/simple-properties";
import { simpleEditorTabAtom } from "@creator/features/tour/state/creator-tour";
import { resetSimpleCategoryAtom } from "../state/simple-category-reset";

function editedStore() {
  const store = createStore();
  store.set(resetPresetAtom);
  const input = partsOf("input").find(({ name }) => name === "Root")!.classes;
  store.set(componentEditsAtom, {
    input: { partClasses: { Root: cn(input, "px-8 bg-primary") } },
  });
  store.set(generateSimplePaletteAtom, "#ef4444", "both");
  store.set(applyTypographyScaleAtom, "large");
  store.set(applyVisualStyleAtom, borderStyleMembers(), {
    kind: "border",
    id: "bold",
  });
  store.set(presetBuilderAtom, (preset) => ({
    ...preset,
    name: "Scoped draft",
    description: "My description",
    base: {
      ...preset.base,
      layout: { spacing: 0.4, radius: 2 },
      typography: { ...preset.base.typography, letterSpacing: 0.025 },
    },
    recommendations: {
      ...preset.recommendations,
      typography: {
        fontSans: "Roboto",
        fontHeading: "Lora",
        fontMono: "Roboto Mono",
      },
    },
  }));
  return store;
}

test("Simple starts on Colors and default category resets are no-ops", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  assert.equal(store.get(simpleEditorTabAtom), "colors");
  for (const category of ["colors", "design", "components", "info"] as const) {
    assert.equal(store.set(resetSimpleCategoryAtom, category), false, category);
  }
});

test("Colors resets both schemes and semantic tokens without changing other categories or locks", () => {
  const store = editedStore();
  const before = store.get(presetBuilderAtom);
  const edits = store.get(componentEditsAtom);
  store.set(setPaletteLockAtom, "dark", ["--primary"], true);
  store.set(resetSimpleCategoryAtom, "colors");
  const after = store.get(presetBuilderAtom);
  assert.deepEqual(after.colors, defaultPreset.colors);
  assert.deepEqual({ ...after, colors: before.colors }, before);
  assert.deepEqual(store.get(componentEditsAtom), edits);
  assert.deepEqual(store.get(paletteLocksAtom).dark, ["--primary"]);
});

test("Design resets its controls without clearing color tokens, component layout or identity", () => {
  const store = editedStore();
  const before = store.get(presetBuilderAtom);
  store.set(resetSimpleCategoryAtom, "design");
  const after = store.get(presetBuilderAtom);
  assert.deepEqual(after.colors, before.colors);
  assert.equal(after.id, before.id);
  assert.equal(after.name, before.name);
  assert.deepEqual(after.base.layout, defaultPreset.base.layout);
  assert.deepEqual(after.base.typography, defaultPreset.base.typography);
  assert.deepEqual(
    after.recommendations?.typography,
    defaultPreset.recommendations?.typography
  );
  const edits = store.get(componentEditsAtom);
  assert.match(edits.input!.partClasses!.Root!, /px-8/);
  assert.match(edits.input!.partClasses!.Root!, /bg-primary/);
  assert.equal(surfaceBordersAreOriginal(edits), true);
  assert.equal(
    simplePropertyIsOriginal(
      edits,
      [...typographyMembers("body"), ...typographyMembers("heading")],
      "text"
    ),
    true
  );
});

test("Components clears all component overrides, while Info preserves registry identity", () => {
  const store = editedStore();
  const before = store.get(presetBuilderAtom);
  store.set(resetSimpleCategoryAtom, "components");
  assert.deepEqual(store.get(componentEditsAtom), {});
  assert.deepEqual(store.get(animationSettingsAtom), {});
  assert.deepEqual(
    store.get(presetBuilderAtom).base.layout,
    before.base.layout
  );
  assert.deepEqual(store.get(presetBuilderAtom).colors, before.colors);
  assert.deepEqual(
    store.get(presetBuilderAtom).recommendations,
    before.recommendations
  );
  store.set(resetSimpleCategoryAtom, "info");
  const after = store.get(presetBuilderAtom);
  assert.equal(after.name, DRAFT_NAME);
  assert.equal(after.description, defaultPreset.description);
  assert.equal(after.id, before.id);
  assert.equal(after.path, before.path);
  assert.equal(after.version, before.version);
});

test("every category reset is one undoable step, with no duplicate steps for repeated resets", () => {
  for (const category of ["colors", "design", "components", "info"] as const) {
    const store = editedStore();
    store.set(startCreatorHistoryAtom, 1000);
    const before = store.get(creatorDraftContentAtom);
    const unsubscribe = store.sub(creatorDraftContentAtom, () =>
      store.set(recordCreatorHistoryAtom, 2000)
    );
    store.set(resetSimpleCategoryAtom, category);
    const after = store.get(creatorDraftContentAtom);
    assert.equal(store.get(creatorHistoryEntriesAtom).length, 2, category);
    store.set(undoCreatorAtom);
    assert.deepEqual(store.get(creatorDraftContentAtom), before, category);
    store.set(redoCreatorAtom);
    assert.deepEqual(store.get(creatorDraftContentAtom), after, category);
    store.set(resetSimpleCategoryAtom, category);
    assert.equal(store.get(creatorHistoryEntriesAtom).length, 2, category);
    unsubscribe();
  }
});
