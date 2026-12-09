import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";

test("InputGroup styles native and composed inputs without unstyled", { timeout: 180_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  try {
    await skipCreatorTour(page);
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=default`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    const frame = page.frameLocator('iframe[title="Preset playground"]');
    for (const component of ["Input Group", "Autocomplete", "Combobox", "Command"]) {
      await selectCreatorComponent(page, component);
      const input = frame.locator('[data-slot="input-group"] > input').first();
      await input.waitFor({ timeout: 60_000 });
      await input.focus();
      const styles = await input.evaluate((element) => {
        const group = element.parentElement!;
        return {
          border: getComputedStyle(element).borderTopWidth,
          background: getComputedStyle(element).backgroundColor,
          groupHeight: group.getBoundingClientRect().height,
          inputHeight: element.getBoundingClientRect().height,
          invalidProps: element.hasAttribute("unstyled") || element.hasAttribute("nativeInput"),
        };
      });
      assert.equal(styles.border, "0px", component);
      assert.equal(styles.background, "rgba(0, 0, 0, 0)", component);
      assert.ok(styles.inputHeight <= styles.groupHeight, component);
      assert.equal(styles.invalidProps, false, component);
    }
  } finally {
    await browser.close();
  }
});
