import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { SHOWCASE_PRESETS } from "../../../../lib/showcase-presets";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";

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

test(
  "Select popups align with the trigger value and stay still on hover in every showcase preset",
  { timeout: 240_000 },
  async () => {
    const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
        (process.platform === "win32" && existsSync(edge) ? edge : undefined),
    });

    try {
      for (const showcase of SHOWCASE_PRESETS) {
        const context = await browser.newContext({
          viewport: { width: 1440, height: 1000 },
        });
        const page = await context.newPage();
        try {
          await skipCreatorTour(page);
          await page.goto(`${baseUrl}/preset/create?preset=${showcase.id}`, {
            waitUntil: "domcontentloaded",
            timeout: 60_000,
          });
          await selectCreatorComponent(page, "Select");

          const frame = page.frameLocator('iframe[title="Preset playground"]');
          const trigger = frame
            .locator('[data-preview-scenario="select"] [data-slot="select-trigger"]')
            .first();
          await trigger.waitFor({ timeout: 60_000 });
          await trigger.click();

          const popup = frame.locator('[data-slot="select-popup"][data-open]').first();
          await popup.waitFor({ timeout: 10_000 });

          const items = popup.locator('[data-slot="select-item"]');
          const firstItemText = items.first().locator('[data-slot="select-item-text"]');
          const secondItem = items.nth(1);
          const secondItemText = secondItem.locator('[data-slot="select-item-text"]');

          const [triggerBox, popupBox, valueBox, firstTextBox, secondTextBeforeHover] = await Promise.all([
            trigger.boundingBox(),
            popup.boundingBox(),
            trigger.locator('[data-slot="select-value"]').boundingBox(),
            firstItemText.boundingBox(),
            secondItemText.boundingBox(),
          ]);
          assert.ok(triggerBox && popupBox && valueBox && firstTextBox && secondTextBeforeHover, showcase.id);
          assert.ok(
            Math.abs(popupBox.x - triggerBox.x) < 0.5,
            `${showcase.id}: popup should align with the trigger (${popupBox.x} vs ${triggerBox.x})`
          );
          assert.ok(
            Math.abs(valueBox.x - firstTextBox.x) < 0.5,
            `${showcase.id}: popup item text should align with the trigger value (${firstTextBox.x} vs ${valueBox.x})`
          );

          await secondItem.hover();
          const secondTextAfterHover = await secondItemText.boundingBox();
          assert.ok(secondTextAfterHover, showcase.id);
          assert.ok(
            Math.abs(secondTextBeforeHover.x - secondTextAfterHover.x) < 0.5,
            `${showcase.id}: hover should not move the item text (${secondTextAfterHover.x} vs ${secondTextBeforeHover.x})`
          );
          assert.ok(
            Math.abs(secondTextBeforeHover.width - secondTextAfterHover.width) < 0.5,
            `${showcase.id}: hover should not resize the item text (${secondTextAfterHover.width} vs ${secondTextBeforeHover.width})`
          );
        } finally {
          await context.close();
        }
      }
    } finally {
      await browser.close();
    }
  }
);
