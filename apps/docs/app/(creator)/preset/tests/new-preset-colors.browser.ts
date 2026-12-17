import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "new presets return to Colors after client navigation, even after using Design",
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
      await page.goto(process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000", {
        waitUntil: "domcontentloaded",
      });
      const open = async () => {
        await page.getByRole("link", { name: "Presets", exact: true }).click();
        await page
          .getByRole("button", { name: "New preset", exact: true })
          .click();
      };
      const editor = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      const assertColors = async () => {
        await editor
          .getByRole("tabpanel", { name: "Colors", exact: true })
          .waitFor();
        assert.equal(
          await editor
            .getByRole("tab", { name: "Colors", exact: true })
            .getAttribute("aria-selected"),
          "true"
        );
      };
      await open();
      await assertColors();
      await editor.getByRole("tab", { name: "Design", exact: true }).click();
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await open();
      await assertColors();
      await editor.getByRole("tab", { name: "Design", exact: true }).click();
      await editor
        .getByLabel("Global corner radius in pixels", { exact: true })
        .fill("8");
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? "null")?.preset.base.layout.radius ===
          8 / 16,
        CREATOR_DRAFT_KEY
      );
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await open();
      const replacement = page.getByRole("dialog");
      await replacement
        .getByRole("button", { name: "Start fresh", exact: true })
        .click();
      await assertColors();
    } finally {
      await browser.close();
    }
  }
);
