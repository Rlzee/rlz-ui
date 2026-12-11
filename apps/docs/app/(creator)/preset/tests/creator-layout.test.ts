import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CreatorViewportGate } from "@creator/workspace/components/creator-viewport-gate";
import { CREATOR_MIN_WIDTH, CREATOR_VIEWPORT_QUERY } from "@creator/workspace/lib/creator-viewport";

test("Creator access uses a viewport width rather than device or user-agent detection", () => {
  assert.equal(CREATOR_MIN_WIDTH, 1024);
  assert.equal(CREATOR_VIEWPORT_QUERY, "(min-width: 1024px)");
});

test("server rendering waits for the viewport without mounting the editor", () => {
  let editorRenders = 0;
  function Editor() {
    editorRenders++;
    return createElement("div", null, "Editor mounted");
  }
  const html = renderToStaticMarkup(createElement(CreatorViewportGate, {
    children: createElement(Editor),
  }));
  assert.equal(editorRenders, 0);
  assert.match(html, /Preparing the Creator/);
  assert.doesNotMatch(html, /Editor mounted/);
});
