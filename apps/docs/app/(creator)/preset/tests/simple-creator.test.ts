import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import {
  applySimpleProperty,
  SIMPLE_TARGETS,
  simplePropertyValue,
  SIMPLE_PROPERTIES,
  simplePreciseToken,
  simplePreciseValue,
  resetSimpleProperty,
} from "@creator/features/components/lib/simple-properties";
import {
  componentEditsAtom,
  setComponentEditAtom,
} from "@creator/core/state/preset-builder";
import { applySimplePropertyAtom } from "@creator/features/components/state/simple-component-actions";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";

test("all simple targets correspond to editable component parts", () => {
  for (const target of SIMPLE_TARGETS) {
    assert.ok(
      partsOf(target.component).some((part) => part.name === target.part),
      target.component
    );
  }
});

test("quick choices and precise values use recognized appearance utilities", () => {
  const members = [SIMPLE_TARGETS[0]!];
  for (const property of SIMPLE_PROPERTIES) {
    for (const [value] of property.options) {
      const edits = applySimpleProperty({}, members, property.prefix, value);
      assert.equal(
        simplePropertyValue(edits, members, property.prefix),
        value,
        `${property.prefix}: ${value}`
      );
    }
    if (property.precise) {
      const number = property.precise.min + property.precise.step;
      const token = simplePreciseToken(property, number)!;
      const edits = applySimpleProperty({}, members, property.prefix, token);
      assert.equal(
        simplePropertyValue(edits, members, property.prefix),
        token,
        property.prefix
      );
      assert.equal(simplePreciseValue(property, token), number);
      assert.equal(
        simplePreciseToken(property, property.precise.max + 1),
        undefined
      );
      assert.equal(simplePreciseToken(property, NaN), undefined);
    }
  }
});

test("precise spacing changes supersede directional overrides but preserve unrelated styles", () => {
  const members = [SIMPLE_TARGETS[0]!];
  const edits = {
    button: { partClasses: { Root: "p-4 pl-1 pr-2 hover:px-8 text-red-500" } },
  };
  const next = applySimpleProperty(edits, members, "px", "[13px]");
  assert.equal(
    next.button!.partClasses!.Root,
    "p-4 hover:px-8 text-red-500 px-[13px]"
  );
  assert.equal(applySimpleProperty(edits, members, "px", "[-5px]"), edits);
  assert.equal(applySimpleProperty(edits, members, "px", "[2000px]"), edits);
  assert.equal(applySimpleProperty(edits, members, "px", "[var(--x)]"), edits);
});

test("restoring one property restores individual defaults without resetting other edits", () => {
  const members = SIMPLE_TARGETS.filter((target) =>
    ["button", "input"].includes(target.component)
  );
  const edited = applySimpleProperty({}, members, "rounded", "[13px]");
  const withPadding = applySimpleProperty(edited, members, "px", "[21px]");
  const restored = resetSimpleProperty(withPadding, members, "rounded");
  for (const member of members) {
    assert.equal(
      simplePropertyValue(restored, [member], "rounded"),
      simplePropertyValue({}, [member], "rounded")
    );
    assert.equal(simplePropertyValue(restored, [member], "px"), "[21px]");
  }
});

test("a simple batch changes selected parts and preserves advanced edits", () => {
  const store = createStore();
  store.set(componentEditsAtom, {
    button: {
      partClasses: { Root: "px-3 rounded-sm bg-red-500 hover:bg-blue-500" },
      defaultVariants: { size: "lg" },
    },
    card: { partClasses: { Root: "rounded-xl p-8" } },
  });
  const members = SIMPLE_TARGETS.filter((target) =>
    ["button", "input"].includes(target.component)
  );
  store.set(applySimplePropertyAtom, members, "rounded", "full");
  const edits = store.get(componentEditsAtom);
  assert.equal(simplePropertyValue(edits, members, "rounded"), "full");
  assert.match(
    edits.button!.partClasses!.Root!,
    /bg-red-500 hover:bg-blue-500/
  );
  assert.deepEqual(edits.button!.defaultVariants, { size: "lg" });
  assert.equal(edits.card!.partClasses!.Root, "rounded-xl p-8");
  store.set(creatorModeAtom, "simple");
  store.set(creatorModeAtom, "advanced");
  assert.deepEqual(store.get(componentEditsAtom), edits);
  store.set(setComponentEditAtom, "input", {
    partClasses: { Root: "rounded-sm px-2" },
  });
  assert.equal(
    simplePropertyValue(store.get(componentEditsAtom), members, "rounded"),
    undefined
  );
});

test("custom and mixed advanced values are not mistaken for a simple option", () => {
  const members = [SIMPLE_TARGETS[0]!];
  const edits = { button: { partClasses: { Root: "rounded-[13px] px-7" } } };
  assert.equal(simplePropertyValue(edits, members, "rounded"), "[13px]");
  assert.equal(
    applySimpleProperty(edits, members, "rounded", "invalid"),
    edits
  );
  assert.equal(applySimpleProperty(edits, members, "bg", "red-500"), edits);
  assert.deepEqual(applySimpleProperty(edits, [], "rounded", "sm"), edits);
});
