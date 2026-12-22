import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SHOWCASE_PRESETS, findShowcasePreset } from "../../../../lib/showcase-presets";
import { showcasePartClass } from "../../../../lib/presets/component-styles";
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

test("preset Select items keep pseudo-elements out of the layout until hover or highlight", () => {
  for (const item of SHOWCASE_PRESETS) {
    const classes = showcasePartClass(item.preset, "select", "Item") ?? "";
    const unconditionalPseudo = classes
      .split(/\s+/)
      .filter((token) => /^(?:before|after):/.test(token));
    assert.deepEqual(
      unconditionalPseudo,
      [],
      `${item.id}: Select item pseudo-elements must only exist on hover or highlight`
    );
  }

  const grey = showcasePartClass(findShowcasePreset("grey")!.preset, "select", "Item");
  assert.match(
    grey ?? "",
    /(^|\s)leading-4(\s|$)/,
    "Grey keeps the default Select item line-height"
  );
});
