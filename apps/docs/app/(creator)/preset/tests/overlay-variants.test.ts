import assert from "node:assert/strict";
import { test } from "node:test";
import { capabilitiesOf, partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { generateComponentSource } from "../lib/generated-source.server";
import { compileSourcePreview } from "../lib/source-preview/compile.server";
import { currentVariantAxes } from "../lib/component-edits";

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

test("Toast exports custom appearances while preserving both layouts and manager wiring", async () => {
  const axes = currentVariantAxes(capabilitiesOf("toast"));
  assert.ok(axes.some(({ name }) => name === "appearance"));
  assert.ok(!axes.some(({ name }) => name === "variant"));
  const edit = {
    variants: {
      appearance: [
        { value: "default" },
        { value: "brand", classes: "bg-[#123abc] text-white" },
      ],
    },
    defaultVariants: { appearance: "brand" },
  };
  const generated = await generateComponentSource("toast", edit);
  assert.deepEqual(generated.warnings, []);
  assert.match(generated.code, /brand: "bg-\[#123abc\] text-white"/);
  assert.match(generated.code, /appearance: "brand"/);
  assert.match(generated.code, /variant\?: "stacked" \| "anchored"/);
  assert.match(generated.code, /variant = "stacked"/);
  assert.match(
    generated.code,
    /variant === "anchored" \? anchoredToastManager : stackedToastManager/
  );
  assert.match(generated.code, /<AnchoredToasts appearance=\{appearance\}/);
  assert.match(generated.code, /<StackedToasts[^>]*appearance=\{appearance\}/);
  const bundle = await compileSourcePreview("toast", { toast: edit });
  assert.deepEqual(bundle.warnings, []);
  assert.equal(bundle.previewWarning, undefined);
  assert.ok(
    Object.values(bundle.consumers ?? {})
      .flat()
      .includes("appearance")
  );
  assert.ok(
    bundle.selection?.variantScenarios?.some(
      ({ axis, value }) => axis === "appearance" && value === "brand"
    )
  );
});

test("disabling Toast appearance leaves its native presentation and both layouts available", async () => {
  const generated = await generateComponentSource("toast", {
    variants: { appearance: [] },
  });
  assert.deepEqual(generated.warnings, []);
  assert.doesNotMatch(generated.code, /cva\(/);
  assert.ok(generated.code.includes("baseClassName"));
  assert.ok(generated.code.includes('variant = "stacked"'));
});
