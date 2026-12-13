import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { selectedComponentMembers } from "../lib/component-families";
import {
  applyGradientStyleAtom,
  removeGradientStyleAtom,
  gradientStyleStatus,
} from "../state/gradient-style";
import {
  applyBlurStyleAtom,
  removeBlurStyleAtom,
  blurStyleStatus,
} from "../state/blur-style";
import {
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";

test("Gradient reports mixed selection, toggles off and preserves other properties", () => {
  const store = createStore();
  const all = selectedComponentMembers([
    "button",
    "badge",
    "checkbox",
    "switch",
  ]);
  store.set(componentEditsAtom, {
    button: {
      partClasses: { Root: "px-8" },
      variants: { variant: [{ value: "secondary", classes: "bg-accent" }] },
    },
  });
  assert.equal(gradientStyleStatus(store.get(componentEditsAtom), all), "none");
  store.set(applyGradientStyleAtom, selectedComponentMembers(["button"]));
  assert.equal(
    gradientStyleStatus(store.get(componentEditsAtom), all),
    "mixed"
  );
  store.set(applyGradientStyleAtom, all);
  assert.equal(gradientStyleStatus(store.get(componentEditsAtom), all), "all");
  store.set(removeGradientStyleAtom, all);
  const edits = store.get(componentEditsAtom);
  assert.equal(gradientStyleStatus(edits, all), "none");
  assert.equal(edits.button!.partClasses!.Root, "px-8");
  assert.deepEqual(
    edits.button!.variants!.variant!.find(({ value }) => value === "secondary"),
    { value: "secondary", classes: "bg-accent" }
  );
  assert.match(
    edits.button!.variants!.variant!.find(({ value }) => value === "primary")!
      .classes!,
    /bg-primary/
  );
  assert.equal(store.set(removeGradientStyleAtom, all), false);
});

test("Blur toggles independently from Gradient and restores native popup colors", () => {
  const store = createStore();
  const members = selectedComponentMembers(["button", "input"]);
  store.set(componentEditsAtom, {
    select: {
      partClasses: { Popup: "bg-popover p-8 rounded-xl", Trigger: "px-6" },
    },
  });
  store.set(applyGradientStyleAtom, members);
  store.set(applyBlurStyleAtom, selectedComponentMembers(["button"]));
  assert.equal(
    blurStyleStatus(store.get(componentEditsAtom), members),
    "mixed"
  );
  store.set(applyBlurStyleAtom, members);
  assert.equal(blurStyleStatus(store.get(componentEditsAtom), members), "all");
  store.set(removeBlurStyleAtom, members);
  const edits = store.get(componentEditsAtom);
  assert.equal(blurStyleStatus(edits, members), "none");
  assert.equal(gradientStyleStatus(edits, members), "all");
  assert.match(edits.select!.partClasses!.Popup!, /p-8/);
  assert.match(edits.select!.partClasses!.Popup!, /rounded-xl/);
  assert.match(edits.select!.partClasses!.Popup!, /(?:^|\s)bg-popover(?:\s|$)/);
  assert.equal(edits.select!.partClasses!.Trigger, "px-6");
  assert.equal(store.set(removeBlurStyleAtom, members), false);
});

test("removing a style is one undoable step and status follows Undo/Redo", () => {
  for (const style of ["gradient", "blur"] as const) {
    const store = createStore();
    const members = selectedComponentMembers(["button", "switch"]);
    if (style === "gradient") store.set(applyGradientStyleAtom, members);
    else store.set(applyBlurStyleAtom, members);
    store.set(startCreatorHistoryAtom, 1000);
    const before = store.get(componentEditsAtom);
    const unsubscribe = store.sub(creatorDraftContentAtom, () =>
      store.set(recordCreatorHistoryAtom, 2000)
    );
    if (style === "gradient") store.set(removeGradientStyleAtom, members);
    else store.set(removeBlurStyleAtom, members);
    const after = store.get(componentEditsAtom);
    assert.notDeepEqual(after, before);
    store.set(undoCreatorAtom);
    assert.deepEqual(store.get(componentEditsAtom), before);
    store.set(redoCreatorAtom);
    assert.deepEqual(store.get(componentEditsAtom), after);
    unsubscribe();
  }
});
