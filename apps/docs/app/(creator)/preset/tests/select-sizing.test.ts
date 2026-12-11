import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { findShowcasePreset } from "../../../../lib/showcase-presets";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";

test("Select borrows the active Button's default sizing and outline styles", async () => {
  for (const id of ["default", "grey"]) {
    const preset = findShowcasePreset(id)!.preset;
    const bundle = await compileSourcePreview(
      "select",
      preset.components ?? {}
    );
    assert.deepEqual(bundle.warnings, []);
    const loaded = new SourcePreviewRuntime().load(
      bundle,
      sourcePreviewExternals(bundle)
    );
    const markup = renderToStaticMarkup(React.createElement(loaded.preview));
    const trigger = markup.match(
      /<button[^>]*data-slot="select-trigger"[^>]*>/
    )?.[0];
    assert.ok(trigger, id);
    assert.ok(
      trigger.includes("h-9"),
      `${id}: trigger keeps its default height`
    );
    assert.ok(trigger.includes("bg-secondary"), id);
    assert.ok(
      !trigger.includes("border-primary"),
      `${id}: the primary Button palette does not replace outline styles`
    );
    assert.ok(!trigger.includes("shadow-primary"), id);
  }
});
