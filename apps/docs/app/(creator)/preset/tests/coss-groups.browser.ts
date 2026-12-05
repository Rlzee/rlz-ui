import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { CREATOR_DRAFT_KEY } from "../lib/creator-draft";

test(
  "coss selection group preview preserves selection controls and does not edit the preset",
  { timeout: 120_000 },
  async () => {
    const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
        (process.platform === "win32" && existsSync(edge) ? edge : undefined),
    });
    const page = await browser.newPage({
      viewport: { width: 1700, height: 1100 },
    });
    try {
      await skipCreatorTour(page);
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create?preset=coss`,
        {
          waitUntil: "domcontentloaded",
          timeout: 60_000,
        }
      );
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? "null")?.preset.name ===
          "coss-inspired",
        CREATOR_DRAFT_KEY
      );
      const saved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!),
        CREATOR_DRAFT_KEY
      );
      const frame = page.frameLocator('iframe[title="Preset playground"]');
      await page.getByRole("button", { name: "Select", exact: true }).click();
      const source = frame.locator('[data-source-preview="select"]');
      await source
        .locator('[data-preview-status="pending"]')
        .waitFor({ state: "hidden", timeout: 60_000 });
      const trigger = source
        .locator(
          '[data-preview-scenario="select"] [data-slot="select-trigger"]'
        )
        .first();
      await trigger.waitFor();
      const before = await trigger.evaluate((element) => ({
        classes: element.className,
        height: element.getBoundingClientRect().height,
        border: getComputedStyle(element).borderColor,
      }));
      await page
        .getByRole("button", { name: "Style groups", exact: true })
        .click();
      await page
        .getByRole("combobox", { name: "Style group", exact: true })
        .click();
      await page
        .getByRole("option", { name: "Selection items", exact: true })
        .click();
      await frame
        .getByRole("combobox", { name: "Group preview component", exact: true })
        .waitFor();
      await source
        .locator('[data-preview-status="pending"]')
        .waitFor({ state: "hidden", timeout: 60_000 });
      await trigger.waitFor();
      const after = await trigger.evaluate((element) => ({
        classes: element.className,
        height: element.getBoundingClientRect().height,
        border: getComputedStyle(element).borderColor,
      }));
      const chrome = await frame
        .getByRole("combobox", { name: "Group preview component", exact: true })
        .evaluate((element) => ({
          classes: element.className,
          height: element.getBoundingClientRect().height,
          border: getComputedStyle(element).borderColor,
        }));
      const current = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!),
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(
        current.edits,
        saved.edits,
        "opening a group must not write styles"
      );
      assert.deepEqual(after, before);
      assert.ok(after.height >= 28, `Select trigger height: ${after.height}`);
      assert.ok(chrome.height >= 28, `Group selector height: ${chrome.height}`);
      assert.equal(
        chrome.height,
        36,
        "preview chrome keeps the native Select size"
      );
      assert.ok(
        !chrome.classes.includes("disabled:opacity-64"),
        "preview chrome must not become the coss source component"
      );
      assert.ok(!after.classes.includes("border-primary"));
      for (const component of ["combobox", "autocomplete"]) {
        await frame
          .getByRole("combobox", {
            name: "Group preview component",
            exact: true,
          })
          .click();
        await frame
          .getByRole("option", { name: component, exact: true })
          .click();
        const currentSource = frame.locator(
          `[data-source-preview="${component}"]`
        );
        await currentSource.waitFor();
        const field = currentSource
          .locator(
            `[data-preview-scenario="${component}"] input:not([type="hidden"])`
          )
          .first();
        await field.waitFor({ timeout: 60_000 });
        assert.ok(
          (await field.evaluate(
            (element) =>
              (
                element.closest(
                  '[data-slot="input-group"], [data-slot="combobox-input-group"]'
                ) ?? element
              ).getBoundingClientRect().height
          )) >= 28,
          `${component}: coss field height`
        );
        assert.equal(
          await frame
            .getByRole("combobox", {
              name: "Group preview component",
              exact: true,
            })
            .evaluate((element) => element.getBoundingClientRect().height),
          36
        );
      }
      const finalSaved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!),
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(
        finalSaved.edits,
        saved.edits,
        "switching group members must not write styles"
      );
    } finally {
      await browser.close();
    }
  }
);
