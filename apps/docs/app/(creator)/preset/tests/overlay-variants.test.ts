import assert from "node:assert/strict";
import { test } from "node:test";
import { capabilitiesOf, partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import { generateComponentSource } from "@creator/features/export/lib/generated-source.server";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";

test("Preview Card detects the styled popup instead of its invisible portal", async () => {
  const popup = partsOf("preview-card").find(({ name }) => name === "Popup");
  assert.equal(popup?.slot, "preview-card-popup");
  assert.ok(popup?.classes.includes("bg-popover"));
  const edit = {
    variants: {
      variant: [{ value: "brand", partClasses: { Popup: "bg-[#123abc]" } }],
    },
    defaultVariants: { variant: "brand" },
  };
  const generated = await generateComponentSource("preview-card", edit);
  assert.deepEqual(generated.warnings, []);
  assert.match(generated.code, /VariantProps<typeof presetPopupVariants>/);
  assert.ok(generated.code.includes("bg-[#123abc]"));
  assert.ok(generated.code.includes('data-slot="preview-card-portal"'));
  const bundle = await compileSourcePreview("preview-card", {
    "preview-card": edit,
  });
  assert.deepEqual(bundle.warnings, []);
  assert.equal(bundle.previewWarning, undefined);
  assert.ok(
    Object.values(bundle.consumers ?? {})
      .flat()
      .includes("variant")
  );
});

test("Toast exposes styled message parts while preserving both layouts and manager wiring", async () => {
  assert.ok(!capabilitiesOf("toast")?.variants?.some(({ name }) => name === "appearance"));
  for (const part of ["Content", "Title", "Description", "Action", "Icon"]) {
    assert.ok(partsOf("toast").some(({ name }) => name === part), part);
  }
  const edit = {
    partClasses: { Title: "font-semibold text-[#123abc]" },
  };
  const generated = await generateComponentSource("toast", edit);
  assert.deepEqual(generated.warnings, []);
  assert.ok(generated.code.includes("font-semibold text-[#123abc]"));
  assert.ok(generated.code.includes('appearance?: "default"'));
  assert.match(generated.code, /variant\?: "stacked" \| "anchored"/);
  assert.match(generated.code, /variant = "stacked"/);
  assert.match(
    generated.code,
    /variant === "anchored" \? anchoredToastManager : stackedToastManager/
  );
  assert.match(generated.code, /<AnchoredToasts\s*\/>/);
  assert.match(generated.code, /<StackedToasts defaultPosition=\{defaultPosition\}/);
  assert.match(generated.code, /<ToastProvider \{\.\.\.providerProps\} toastManager=\{manager\}/);
  const bundle = await compileSourcePreview("toast", { toast: edit });
  assert.deepEqual(bundle.warnings, []);
  assert.equal(bundle.previewWarning, undefined);
  assert.ok(
    !bundle.selection?.variantScenarios?.some(({ axis }) => axis === "appearance")
  );
});

test("Toast native presentation needs no appearance CVA and keeps both layouts available", async () => {
  const generated = await generateComponentSource("toast", {});
  assert.deepEqual(generated.warnings, []);
  assert.doesNotMatch(generated.code, /cva\(/);
  assert.ok(generated.code.includes("baseClassName"));
  assert.ok(generated.code.includes('variant = "stacked"'));
});
