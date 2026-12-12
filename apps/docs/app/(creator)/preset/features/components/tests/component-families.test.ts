import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { applySimplePropertyAtom } from "../state/simple-component-actions";
import {
  COMPONENT_CHOICES,
  selectedComponentMembers,
} from "../lib/component-families";
import { SIMPLE_TARGETS } from "../lib/simple-properties";

test("Simple offers Buttons and Fields rather than overlapping composed controls", () => {
  const controls = COMPONENT_CHOICES.filter(
    ({ family }) => family === "Controls"
  );
  assert.deepEqual(
    controls.map(({ label }) => label),
    ["Buttons", "Fields", "Toggles"]
  );
  for (const id of ["select", "textarea", "combobox", "autocomplete"]) {
    assert.equal(
      COMPONENT_CHOICES.some((choice) => choice.id === id),
      false
    );
  }
  assert.deepEqual(
    selectedComponentMembers(["button"])
      .map(({ component }) => component)
      .sort(),
    ["button", "select"]
  );
  assert.deepEqual(
    selectedComponentMembers(["input"])
      .map(({ component }) => component)
      .sort(),
    ["autocomplete", "combobox", "input", "textarea"]
  );
});

test("family selection covers every native target once, and search includes its constituent controls", () => {
  const all = selectedComponentMembers(COMPONENT_CHOICES.map(({ id }) => id));
  const keys = (members: { component: string; part: string }[]) =>
    members.map(({ component, part }) => `${component}:${part}`).sort();
  assert.deepEqual(keys(all), keys(SIMPLE_TARGETS));
  assert.deepEqual(
    selectedComponentMembers(["input", "input"]),
    selectedComponentMembers(["input"])
  );
  const fields = COMPONENT_CHOICES.find(({ label }) => label === "Fields")!;
  for (const word of ["input", "textarea", "combobox", "autocomplete"])
    assert.ok(fields.keywords.toLowerCase().includes(word));
});

test("Fields edits all field members together without editing Buttons or Select", () => {
  const store = createStore();
  const button = { partClasses: { Root: "px-6 border-primary" } };
  store.set(componentEditsAtom, { button });
  store.set(
    applySimplePropertyAtom,
    selectedComponentMembers(["input"]),
    "rounded",
    "xl"
  );
  const edits = store.get(componentEditsAtom);
  for (const { component, part } of selectedComponentMembers(["input"])) {
    assert.match(
      edits[component]!.partClasses![part]!,
      /rounded-xl/,
      component
    );
  }
  assert.deepEqual(edits.button, button);
  assert.equal(edits.select, undefined);
});

test("Buttons edits Button and Select together while keeping field overrides intact", () => {
  const store = createStore();
  const input = { partClasses: { Root: "border-primary px-6" } };
  store.set(componentEditsAtom, { input });
  store.set(
    applySimplePropertyAtom,
    selectedComponentMembers(["button"]),
    "rounded",
    "none"
  );
  const edits = store.get(componentEditsAtom);
  assert.match(edits.button!.partClasses!.Root!, /rounded-none/);
  assert.match(edits.select!.partClasses!.Trigger!, /rounded-none/);
  assert.deepEqual(edits.input, input);
});
