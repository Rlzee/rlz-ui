import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { capabilitiesOf } from "@rlzee/ui/registry/resolve-capabilities";
import { currentVariantOptions } from "@creator/core/lib/component-edits";
import { builtinVariantClasses } from "@creator/core/lib/variant-classes";
import { previewSelection, previewSelectionDefinition } from "@creator/features/live-preview/lib/source-preview/selection";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";

test("Input colors from compound rules appear as the value's built-in classes", () => {
  const axis = capabilitiesOf("input")!.variants!.find(({ name }) => name === "variant")!;
  assert.equal(builtinVariantClasses("input", axis, "primary"), "bg-input");
  assert.equal(builtinVariantClasses("input", axis, "secondary"), "bg-accent/60");
});

test("an explicit empty list disables an axis in its controls and preview selection", () => {
  const axis = capabilitiesOf("button")!.variants!.find(({ name }) => name === "variant")!;
  const edit = { variants: { variant: [] }, defaultVariants: { variant: "primary" } };
  assert.deepEqual(currentVariantOptions(axis, edit), []);
  assert.equal(previewSelection("button", edit).variant, undefined);
  assert.equal(previewSelectionDefinition("button", edit).axes.variant, undefined);
  assert.ok(!previewSelectionDefinition("button", edit).variantScenarios?.some(({ axis }) => axis === "variant"));
});

test("a variant-free preview renders with ordinary part classes and no stale gallery", async () => {
  const edits = { button: {
    variants: { variant: [], size: [] },
    partClasses: { Root: "inline-flex rounded-full p-4" },
  } };
  const bundle = await compileSourcePreview("button", edits);
  assert.equal(bundle.previewWarning, undefined);
  assert.deepEqual(bundle.warnings, []);
  const runtime = new SourcePreviewRuntime();
  const loaded = runtime.load(bundle, sourcePreviewExternals(bundle));
  runtime.setSelection(previewSelection("button", edits.button));
  assert.ok(!loaded.scenarios.some(({ id }) => id.startsWith("variant-") || id === "button-variants"));
  const markup = renderToStaticMarkup(React.createElement(loaded.preview));
  assert.ok(markup.includes("rounded-full"));
  assert.ok(!markup.includes("bg-primary"));
});
