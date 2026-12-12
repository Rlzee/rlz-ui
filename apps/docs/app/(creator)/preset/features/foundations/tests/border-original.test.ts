import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { cn } from "@rlz/ui/lib/cn";
import {
  componentEditsAtom,
  resetPresetAtom,
} from "@creator/core/state/preset-builder";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import {
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  creatorHistoryEntriesAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";
import {
  BORDER_STYLES,
  applyVisualStyle,
  borderStyleMembers,
  resetSurfaceBorders,
  surfaceBordersAreOriginal,
} from "../lib/style-recipes";
import { resetSurfaceBordersAtom } from "../state/design-actions";

test("Original borders restore native dark rings and preserve controls, layout and focus", () => {
  const native = partsOf("card").find(({ name }) => name === "Root")!.classes;
  const initial = {
    card: {
      partClasses: {
        Root: cn(native, "p-8 hover:border-primary focus-visible:ring-4"),
      },
    },
    input: { partClasses: { Root: "border-2 border-primary px-6" } },
    button: {
      partClasses: { Root: "border-2 border-primary" },
      variants: {
        variant: [{ value: "outline", classes: "border border-primary" }],
      },
    },
  };
  assert.equal(surfaceBordersAreOriginal(initial), true);
  for (const style of BORDER_STYLES) {
    const changed = applyVisualStyle(initial, borderStyleMembers(), {
      kind: "border",
      id: style.id,
    });
    assert.equal(surfaceBordersAreOriginal(changed), false, style.id);
    const restored = resetSurfaceBorders(changed);
    assert.equal(surfaceBordersAreOriginal(restored), true, style.id);
    assert.deepEqual(restored.input, initial.input);
    assert.deepEqual(restored.button, initial.button);
    assert.match(restored.card!.partClasses!.Root!, /p-8/);
    assert.match(restored.card!.partClasses!.Root!, /hover:border-primary/);
    assert.match(restored.card!.partClasses!.Root!, /focus-visible:ring-4/);
    assert.match(restored.card!.partClasses!.Root!, /dark:ring-1/);
    assert.doesNotMatch(restored.card!.partClasses!.Root!, /dark:ring-0/);
  }
});

test("restoring borders is one undoable action and repeated resets are no-ops", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  const changed = applyVisualStyle({}, borderStyleMembers(), {
    kind: "border",
    id: "none",
  });
  store.set(componentEditsAtom, changed);
  store.set(startCreatorHistoryAtom, 1000);
  const unsubscribe = store.sub(creatorDraftContentAtom, () =>
    store.set(recordCreatorHistoryAtom, 2000)
  );
  store.set(resetSurfaceBordersAtom);
  const restored = store.get(componentEditsAtom);
  assert.equal(surfaceBordersAreOriginal(restored), true);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 2);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(componentEditsAtom), changed);
  store.set(redoCreatorAtom);
  assert.deepEqual(store.get(componentEditsAtom), restored);
  store.set(resetSurfaceBordersAtom);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 2);
  unsubscribe();
});
