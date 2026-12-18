import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";

test(
  "Select popup aligns with its trigger for every size",
  { timeout: 120_000 },
  async () => {
    const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
        (process.platform === "win32" && existsSync(edge) ? edge : undefined),
    });

    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 1000 },
      });
      await page.goto(`${baseUrl}/docs/components/select`, {
        waitUntil: "networkidle",
      });

      for (const label of [
        "Extra Small",
        "Small",
        "Medium",
        "Large",
        "Extra Large",
      ]) {
        const trigger = page
          .locator('[data-slot="select-trigger"]')
          .filter({ hasText: new RegExp(`^${label}$`) });
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();

        const popup = page.locator('[data-slot="select-popup"][data-open]');
        await popup.waitFor();

        const [triggerBox, popupBox, valueBox, itemTextBox] = await Promise.all([
          trigger.boundingBox(),
          popup.boundingBox(),
          trigger.locator('[data-slot="select-value"]').boundingBox(),
          popup.locator('[data-slot="select-item-text"]').first().boundingBox(),
        ]);

        assert.ok(triggerBox && popupBox && valueBox && itemTextBox, label);
        assert.ok(
          Math.abs(triggerBox.x - popupBox.x) < 0.5,
          `${label}: popup should align with trigger (${popupBox.x} vs ${triggerBox.x})`
        );
        assert.ok(
          Math.abs(valueBox.x - itemTextBox.x) < 0.5,
          `${label}: item text should align with value (${itemTextBox.x} vs ${valueBox.x})`
        );

        await page.keyboard.press("Escape");
        await popup.waitFor({ state: "detached" });
      }
    } finally {
      await browser.close();
    }
  }
);
