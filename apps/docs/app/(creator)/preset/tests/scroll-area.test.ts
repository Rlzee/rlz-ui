import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";

test("ScrollArea viewport uses axis styles without an overflow shorthand", async () => {
  const bundle = await compileSourcePreview("scroll-area", {});
  assert.deepEqual(bundle.warnings, []);
  const loaded = new SourcePreviewRuntime().load(
    bundle,
    sourcePreviewExternals(bundle)
  );
  const markup = renderToStaticMarkup(React.createElement(loaded.preview));
  const viewport = markup.match(
    /<div[^>]*data-slot="scroll-area-viewport"[^>]*>/
  )?.[0];
  assert.ok(viewport);
  assert.doesNotMatch(viewport, /(?:[;" ])overflow:/);
  assert.match(viewport, /overflow-y:scroll/);
  assert.match(viewport, /overflow-x:scroll/);
});
