import assert from "node:assert/strict";
import { test } from "node:test";
import { previewFontUrls } from "@creator/features/live-preview/lib/preview-fonts";

test("preview requests chosen Google Fonts with supported weights and deduplicates families", () => {
  const urls = previewFontUrls({
    fontHeading: "Lora",
    fontSans: "Roboto",
    fontMono: "Roboto",
  });
  assert.equal(urls.length, 2);
  assert.ok(urls.some((url) => url.includes("family=Lora:wght@")));
  assert.ok(urls.some((url) => url.includes("family=Roboto:wght@")));
  assert.ok(urls.every((url) => url.endsWith("&display=swap")));
  assert.deepEqual(previewFontUrls(undefined), []);
  assert.deepEqual(
    previewFontUrls({ fontSans: "system-ui", fontHeading: "", fontMono: "" }),
    []
  );
});
