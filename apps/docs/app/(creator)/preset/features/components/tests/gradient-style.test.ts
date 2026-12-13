import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import {
  selectedComponentMembers,
  COMPONENT_CHOICES,
} from "../lib/component-families";
import {
  applyGradientStyleAtom,
  GRADIENT_CLASS,
} from "../state/gradient-style";

test("Gradient edits only primary Button and checked selection controls", () => {
  const store = createStore();
  const outline = { value: "outline", classes: "border-2 bg-secondary" };
  store.set(componentEditsAtom, {
    button: {
      partClasses: { Root: "px-8" },
      variants: { variant: [outline], size: [{ value: "sm", classes: "h-8" }] },
    },
    input: { partClasses: { Root: "px-6" } },
    select: { partClasses: { Trigger: "rounded-xl" } },
  });
  const before = structuredClone(store.get(componentEditsAtom));
  store.set(
    applyGradientStyleAtom,
    selectedComponentMembers(COMPONENT_CHOICES.map(({ id }) => id))
  );
  const after = store.get(componentEditsAtom);
  assert.deepEqual(after.button!.partClasses, before.button!.partClasses);
  assert.deepEqual(after.button!.variants!.size, before.button!.variants!.size);
  assert.deepEqual(
    after.button!.variants!.variant!.find(({ value }) => value === "outline"),
    outline
  );
  assert.ok(
    after
      .button!.variants!.variant!.find(({ value }) => value === "primary")!
      .classes!.includes(GRADIENT_CLASS)
  );
  assert.deepEqual(after.input, before.input);
  assert.deepEqual(after.select, before.select);
  for (const [component, parts] of [
    ["switch", ["Root"]],
    ["checkbox", ["Root", "Indicator"]],
  ] as const) {
    for (const part of parts) {
      assert.ok(
        after[component]!.partClasses![part]!.includes(
          `data-checked:${GRADIENT_CLASS}`
        )
      );
    }
  }
  assert.deepEqual(Object.keys(after).sort(), [
    "badge",
    "button",
    "checkbox",
    "input",
    "select",
    "switch",
  ]);
  assert.equal(
    store.set(applyGradientStyleAtom, selectedComponentMembers(["input"])),
    false
  );
  assert.equal(
    store.set(
      applyGradientStyleAtom,
      selectedComponentMembers(["button", "checkbox", "switch"])
    ),
    false
  );
});

test("Badge Gradient preserves every non-primary variant and unrelated component", () => {
  const store = createStore();
  const others = ["secondary", "outline", "error", "info", "success", "warning"].map((value) => ({ value, classes: `text-${value}` }));
  store.set(componentEditsAtom, {
    badge: { partClasses: { Root: "px-4" }, variants: { variant: others } },
    button: { partClasses: { Root: "px-6" } },
  });
  const before = structuredClone(store.get(componentEditsAtom));
  assert.equal(store.set(applyGradientStyleAtom, selectedComponentMembers(["badge"])), true);
  const after = store.get(componentEditsAtom);
  assert.deepEqual(after.badge!.partClasses, before.badge!.partClasses);
  assert.deepEqual(after.badge!.variants!.variant!.filter(({ value }) => value !== "primary"), others);
  assert.ok(after.badge!.variants!.variant!.find(({ value }) => value === "primary")!.classes!.includes(GRADIENT_CLASS));
  assert.deepEqual(after.button, before.button);
  assert.equal(store.set(applyGradientStyleAtom, selectedComponentMembers(["badge"])), false);
});
