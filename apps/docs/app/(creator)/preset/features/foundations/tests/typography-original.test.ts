import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import {
  componentEditsAtom,
  resetPresetAtom,
} from "@creator/core/state/preset-builder";
import {
  applySimpleProperty,
  resetSimpleProperty,
  simplePropertyIsOriginal,
  simplePropertyValue,
} from "@creator/features/components/lib/simple-properties";
import { typographyMembers } from "../lib/style-recipes";
import {
  applyTypographyScaleAtom,
  resetTypographyScaleAtom,
} from "../state/design-actions";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import {
  creatorHistoryEntriesAtom,
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";
import { typographyPropertyValue } from "../lib/typography-values";
import { cn } from "@rlzee/ui/lib/cn";
import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";

test("restored font sizes retain native and custom line heights after rendering class merges", () => {
  const title = { component: "card", part: "Title" };
  const native = partsOf("card").find(({ name }) => name === "Title")!.classes;
  for (const leading of ["leading-none", "leading-relaxed"]) {
    const initial = {
      card: { partClasses: { Title: cn(native, leading, "text-primary") } },
    };
    const changed = applySimpleProperty(initial, [title], "text", "xl");
    const restored = resetSimpleProperty(changed, [title], "text");
    const rendered = cn(native, restored.card!.partClasses!.Title);
    assert.ok(
      rendered.split(/\s+/).includes(leading),
      `${leading} must survive restoring text size`
    );
    assert.ok(
      rendered.split(/\s+/).includes("text-primary"),
      "Text color stays independent"
    );
    assert.equal(
      simplePropertyValue(restored, [title], "text"),
      simplePropertyValue({}, [title], "text")
    );
  }
});

test("native heading weight resolves ui-title as Semibold instead of offering a duplicate Original", () => {
  const headings = typographyMembers("heading");
  assert.equal(typographyPropertyValue({}, headings, "font"), "semibold");
  assert.equal(
    typographyPropertyValue({}, headings, "case"),
    undefined,
    "Mixed native capitalization must not be presented as one default"
  );
  const bold = applySimpleProperty({}, headings, "font", "bold");
  assert.equal(typographyPropertyValue(bold, headings, "font"), "bold");
  assert.equal(
    typographyPropertyValue(
      resetSimpleProperty(bold, headings, "font"),
      headings,
      "font"
    ),
    "semibold"
  );
  assert.equal(
    typographyPropertyValue({}, typographyMembers("body"), "font"),
    undefined,
    "Mixed native weights must not be presented as one default"
  );
});

test("Original recognizes different native values and restores only the chosen typography property", () => {
  for (const [members, prefix, value] of [
    [typographyMembers("heading"), "font", "bold"],
    [typographyMembers("body"), "font", "medium"],
    [typographyMembers("body"), "leading", "relaxed"],
    [typographyMembers("heading"), "case", "uppercase"],
  ] as const) {
    assert.equal(simplePropertyIsOriginal({}, members, prefix), true);
    const changed = applySimpleProperty({}, members, prefix, value);
    assert.equal(simplePropertyIsOriginal(changed, members, prefix), false);
    const withColor = applySimpleProperty(changed, members, "opacity", "50");
    const restored = resetSimpleProperty(withColor, members, prefix);
    assert.equal(simplePropertyIsOriginal(restored, members, prefix), true);
    for (const member of members) {
      assert.equal(
        simplePropertyValue(restored, [member], prefix),
        simplePropertyValue({}, [member], prefix)
      );
    }
    // Resetting typography must not discard an unrelated part override.
    for (const component of Object.keys(withColor)) {
      assert.equal(
        simplePropertyValue(
          restored,
          members.filter((member) => member.component === component),
          "opacity"
        ),
        "50"
      );
    }
  }
});

test("restoring font scale is one undoable step and retains other edits", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(componentEditsAtom, {
    card: { partClasses: { Root: "p-8 bg-primary" } },
  });
  store.set(applyTypographyScaleAtom, "large");
  const before = store.get(componentEditsAtom);
  store.set(startCreatorHistoryAtom, 1000);
  const unsubscribe = store.sub(creatorDraftContentAtom, () =>
    store.set(recordCreatorHistoryAtom, 2000)
  );
  store.set(resetTypographyScaleAtom);
  const after = store.get(componentEditsAtom);
  const members = [
    ...typographyMembers("body"),
    ...typographyMembers("heading"),
  ];
  assert.equal(simplePropertyIsOriginal(after, members, "text"), true);
  assert.match(after.card!.partClasses!.Root!, /p-8/);
  assert.match(after.card!.partClasses!.Root!, /bg-primary/);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 2);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(componentEditsAtom), before);
  store.set(redoCreatorAtom);
  assert.deepEqual(store.get(componentEditsAtom), after);
  store.set(resetTypographyScaleAtom);
  assert.equal(
    store.get(creatorHistoryEntriesAtom).length,
    2,
    "Restoring Original twice is a no-op"
  );
  unsubscribe();
});
