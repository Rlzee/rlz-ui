import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { completionFragment, tailwindCompletions } from "@creator/features/class-editor/lib/tailwind-completions";

test("UI utilities appear in suggestions and the first explorer results without a custom preset", () => {
  const suggestions = tailwindCompletions([]);
  for (const [name, classes] of Object.entries(defaultPreset.base.utilities!)) {
    const item = suggestions.find(({ label }) => label === name)!;
    assert.ok(item, name);
    assert.equal(item.category, "Preset utility");
    assert.equal(item.description, classes);
    assert.ok(suggestions.indexOf(item) < 100);
  }
});

test("preset utilities override their built-in definitions and add searchable suggestions", () => {
  const suggestions = tailwindCompletions(["primary"], {
    "ui-title": "font-bold font-heading text-xl leading-none",
    "brand-panel": "rounded-xl bg-primary p-6",
  });
  assert.equal(suggestions.filter(({ label }) => label === "ui-title").length, 1);
  assert.equal(suggestions.find(({ label }) => label === "ui-title")?.description, "font-bold font-heading text-xl leading-none");
  assert.equal(suggestions.find(({ label }) => label === "brand-panel")?.category, "Preset utility");
  assert.ok(suggestions.some(({ label }) => label === "bg-primary"));
});

test("cleared utilities are not suggested and collisions produce one preset definition", () => {
  const suggestions = tailwindCompletions([], { "ui-title": "", flex: "flex gap-4" });
  assert.ok(!suggestions.some(({ label }) => label === "ui-title"));
  const flex = suggestions.filter(({ label }) => label === "flex");
  assert.equal(flex.length, 1);
  assert.equal(flex[0]!.category, "Preset utility");
});

test("custom utility completion preserves variant prefixes", () => {
  const fragment = completionFragment("rounded-lg hover:ui-t")!;
  const matches = tailwindCompletions([]).filter(({ label }) => label.startsWith(fragment.fragment));
  assert.equal(fragment.prefix, "hover:");
  assert.ok(matches.some(({ label }) => `${fragment.prefix}${label}` === "hover:ui-title"));
});
