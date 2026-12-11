import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { chromium } from "playwright";
import { compilePlaygroundCss } from "@creator/features/live-preview/lib/playground-tailwind";
import { GET } from "../preview/styles/route";

test("InputGroup keeps an open autocomplete input transparent", async () => {
  const source = await readFile(
    new URL("../../../../../../packages/ui/src/components/ui/input-group.tsx", import.meta.url),
    "utf8"
  );
  const overrides = [...source.matchAll(/"(\[&_:is\(input,textarea\)[^"]+)"/g)]
    .map((match) => match[1]!);
  assert.ok(overrides.length > 0);
  const candidates = [...overrides, "data-popup-open:bg-secondary"];
  const css = await compilePlaygroundCss(
    await (await GET()).json(),
    "@theme { --color-secondary: #000; }",
    candidates
  );
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}
      :root { --secondary: #000; --color-secondary: #000; }
      </style>
      <div class="${overrides.join(" ")}" style="background: #121212">
        <input data-popup-open class="data-popup-open:bg-secondary">
      </div>
      <input id="standalone" data-popup-open class="data-popup-open:bg-secondary">`);
    const input = page.locator("div > input");
    for (const focused of [false, true]) {
      if (focused) await input.focus();
      assert.equal(await input.evaluate((element) =>
        getComputedStyle(element).backgroundColor
      ), "rgba(0, 0, 0, 0)");
    }
    assert.equal(await page.locator("#standalone").evaluate((element) =>
      getComputedStyle(element).backgroundColor
    ), "rgb(0, 0, 0)");
  } finally {
    await browser.close();
  }
});
