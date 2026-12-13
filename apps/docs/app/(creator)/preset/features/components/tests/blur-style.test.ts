import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import {
  COMPONENT_CHOICES,
  selectedComponentMembers,
} from "../lib/component-families";
import { applyBlurStyleAtom, blurTargets } from "../state/blur-style";

test("Blur targets selected popup parts only, preserving cards, controls and unrelated settings", () => {
  const store = createStore();
  const card = { partClasses: { Root: "p-8 bg-card" } };
  const button = { partClasses: { Root: "px-6" } };
  store.set(componentEditsAtom, {
    card,
    button,
    popover: {
      partClasses: {
        Popup: "bg-popover p-8 rounded-xl",
        Arrow: "fill-popover",
      },
      props: { modal: "true" },
    },
  });
  const all = selectedComponentMembers(COMPONENT_CHOICES.map(({ id }) => id));
  assert.equal(
    blurTargets([
      { component: "card", part: "Root" },
      { component: "dialog", part: "Header" },
    ]).length,
    0
  );
  assert.equal(store.set(applyBlurStyleAtom, all), true);
  const edits = store.get(componentEditsAtom);
  for (const component of ["dialog", "alert-dialog", "command"]) {
    assert.equal(edits[component], undefined, `${component} must never receive Blur`);
    assert.equal(store.set(applyBlurStyleAtom, [{ component, part: "Popup" }]), false);
  }
  assert.deepEqual(edits.card, card);
  assert.deepEqual(edits.button, button);
  for (const { component, part } of blurTargets(all)) {
    const classes = edits[component]!.partClasses![part]!;
    assert.ok(classes.includes("bg-popover/70"), component);
    assert.ok(classes.includes("backdrop-blur-md"), component);
    assert.doesNotMatch(classes, /(?:^|\s)blur-md(?:\s|$)/);
  }
  assert.match(edits.popover!.partClasses!.Popup!, /p-8/);
  assert.match(edits.popover!.partClasses!.Popup!, /rounded-xl/);
  assert.equal(edits.popover!.partClasses!.Arrow, "fill-popover");
  assert.deepEqual(edits.popover!.props, { modal: "true" });
  assert.equal(store.set(applyBlurStyleAtom, all), false);
  assert.equal(
    store.set(applyBlurStyleAtom, selectedComponentMembers(["card"])),
    false
  );
});

test("Buttons and Fields expose Blur only on their composed popups", () => {
  const store = createStore();
  store.set(componentEditsAtom, {
    select: { partClasses: { Trigger: "px-8" } },
    combobox: { partClasses: { Input: "px-6" } },
    autocomplete: { partClasses: { Input: "px-4" } },
  });
  const before = structuredClone(store.get(componentEditsAtom));
  store.set(applyBlurStyleAtom, selectedComponentMembers(["button", "input"]));
  const edits = store.get(componentEditsAtom);
  for (const [component, part] of [["select", "Trigger"], ["combobox", "Input"], ["autocomplete", "Input"]]) {
    assert.equal(edits[component]!.partClasses![part], before[component]!.partClasses![part]);
    assert.match(edits[component]!.partClasses!.Popup!, /backdrop-blur-md/);
  }
  assert.equal(edits.button, undefined);
  assert.equal(edits.input, undefined);
  assert.equal(edits.textarea, undefined);
});
