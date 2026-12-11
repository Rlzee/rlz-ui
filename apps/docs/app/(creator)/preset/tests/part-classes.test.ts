import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { componentEditsAtom, setComponentEditAtom } from "@creator/core/state/preset-builder";

test("editing a component materializes legacy base classes without losing existing part edits", () => {
  const store = createStore();
  store.set(componentEditsAtom, {
    button: {
      baseClasses: { Root: "rounded-full", Other: "p-4" },
      partClasses: { Root: "rounded-lg" },
      defaultVariants: { variant: "outline" },
    },
  });
  store.set(setComponentEditAtom, "button", { partClasses: { Root: "rounded-none" } });
  const edit = store.get(componentEditsAtom).button;
  assert.equal(edit.baseClasses, undefined);
  assert.deepEqual(edit.partClasses, { Root: "rounded-none", Other: "p-4" });
  assert.deepEqual(edit.defaultVariants, { variant: "outline" });
});

test("resetting a legacy part does not bring its old base back", () => {
  const store = createStore();
  store.set(componentEditsAtom, { button: { baseClasses: { Root: "rounded-full" } } });
  store.set(setComponentEditAtom, "button", { partClasses: { Root: undefined } });
  const edit = store.get(componentEditsAtom).button;
  assert.equal(edit.baseClasses, undefined);
  assert.equal(edit.partClasses, undefined);
});
