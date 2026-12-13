import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Geometry number field, choices, slider and reset share the same radius",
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
        viewport: { width: 1440, height: 1000 },
      });
      await skipCreatorTour(page);
      await page.addInitScript(() =>
        localStorage.setItem("rlz-creator-mode", JSON.stringify("simple"))
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create?preset=default`,
        { waitUntil: "domcontentloaded" }
      );
      const editor = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await editor.getByRole("tab", { name: "Design", exact: true }).click();
      const number = editor.getByLabel("Global corner radius in pixels", {
        exact: true,
      });
      const reset = editor.getByRole("button", {
        name: "Restore original geometry",
        exact: true,
      });
      await number.waitFor();
      assert.equal(
        Number(await number.inputValue()),
        defaultPreset.base.layout.radius * 16
      );
      assert.equal(await reset.isDisabled(), true);
      await editor
        .getByLabel("Global spacing in pixels", { exact: true })
        .fill("5.3");
      const choices = editor.getByRole("group", {
        name: "Geometry",
        exact: true,
      });
      await choices
        .getByRole("button", { name: "Rounded", exact: true })
        .click();
      assert.equal(Number(await number.inputValue()), 16);
      await page.waitForFunction(() => {
        const doc = document.querySelector("iframe")!.contentDocument!;
        const checkbox = doc.querySelector('[data-slot="checkbox"]');
        const indicator = checkbox?.querySelector('[data-slot="checkbox-indicator"]');
        return checkbox && indicator &&
          getComputedStyle(checkbox).borderTopLeftRadius === "6px" &&
          getComputedStyle(indicator).borderTopLeftRadius === "6px";
      });
      await number.fill("12.5");
      await number.press("Tab");
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key)!).preset.base.layout.radius ===
          12.5 / 16,
        CREATOR_DRAFT_KEY
      );
      assert.equal(
        await choices.locator('[aria-pressed="true"]').count(),
        0,
        "A custom radius must not select an unrelated preset"
      );
      await editor
        .getByRole("button", {
          name: "Increase global corner radius in pixels",
          exact: true,
        })
        .click();
      const customRadius = Number(await number.inputValue());
      assert.equal(customRadius, 12.6);
      await reset.click();
      await page.waitForFunction(
        ({ key, radius }) =>
          JSON.parse(localStorage.getItem(key)!).preset.base.layout.radius ===
          radius,
        { key: CREATOR_DRAFT_KEY, radius: defaultPreset.base.layout.radius }
      );
      assert.equal(
        Number(await number.inputValue()),
        defaultPreset.base.layout.radius * 16
      );
      assert.equal(
        Number(
          await editor
            .getByLabel("Global spacing in pixels", { exact: true })
            .inputValue()
        ),
        5.3
      );
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(
        ({ key, radius }) =>
          JSON.parse(localStorage.getItem(key)!).preset.base.layout.radius ===
          radius,
        { key: CREATOR_DRAFT_KEY, radius: customRadius / 16 }
      );
      await page.getByRole("button", { name: "Redo", exact: true }).click();
      await page.waitForFunction(
        ({ key, radius }) =>
          JSON.parse(localStorage.getItem(key)!).preset.base.layout.radius ===
          radius,
        { key: CREATOR_DRAFT_KEY, radius: defaultPreset.base.layout.radius }
      );
      await page.waitForFunction((radius) => {
        const doc = document.querySelector("iframe")!.contentDocument!;
        return (
          getComputedStyle(doc.documentElement)
            .getPropertyValue("--radius")
            .trim() === `${radius}rem`
        );
      }, defaultPreset.base.layout.radius);
      await choices.getByRole("button", { name: "Pill", exact: true }).click();
      await page.waitForFunction(() => {
        const doc = document.querySelector("iframe")!.contentDocument!;
        return getComputedStyle(doc.documentElement).getPropertyValue("--radius").trim() === "2rem";
      });
      const preview = page.frameLocator('iframe[title="Preset playground"]');
      await preview.getByLabel("Preview type", { exact: true }).click();
      const popup = preview.locator('[data-slot="select-popup"]');
      await popup.waitFor();
      assert.equal(await popup.evaluate((element) => getComputedStyle(element).borderTopLeftRadius), "16px");
    } finally {
      await browser.close();
    }
  }
);
