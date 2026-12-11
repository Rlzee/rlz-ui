import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";

test(
  "Advanced foundation settings share selectable examples without editing the draft",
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
        viewport: { width: 1600, height: 1000 },
      });
      await skipCreatorTour(page);
      await page.addInitScript(() =>
        localStorage.setItem("rlz-creator-mode", JSON.stringify("advanced"))
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create?preset=default`,
        { waitUntil: "domcontentloaded" }
      );
      const preview = page.frameLocator('iframe[title="Preset playground"]');
      await preview
        .getByRole("heading", {
          name: "Your interface, together.",
          exact: true,
        })
        .waitFor();
      await page.setViewportSize({ width: 1920, height: 1000 });
      await preview.locator("[data-preset-examples]").waitFor();
      await page.waitForFunction(() => {
        const doc = document.querySelector("iframe")!.contentDocument!;
        const gallery = doc.querySelector("[data-preset-examples]");
        return gallery && getComputedStyle(gallery).columnCount === "3";
      });
      const before = await page.evaluate(
        (key) => localStorage.getItem(key),
        CREATOR_DRAFT_KEY
      );
      await preview
        .getByRole("combobox", { name: "Preview example", exact: true })
        .click();
      await preview
        .getByRole("option", { name: "Payout settings", exact: true })
        .click();
      await preview
        .getByRole("region", { name: "Payout settings example", exact: true })
        .waitFor();
      for (const section of ["Base", "Colors", "Recommendations", "Info"]) {
        await page.getByRole("button", { name: section, exact: true }).click();
        await preview
          .getByRole("region", { name: "Payout settings example", exact: true })
          .waitFor();
        await preview
          .getByRole("heading", { name: "Payout settings", exact: true })
          .waitFor();
      }
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        before
      );
      await page.getByRole("tab", { name: "Simple", exact: true }).click();
      await preview
        .getByRole("region", { name: "Payout settings example", exact: true })
        .waitFor();
      await preview
        .getByRole("combobox", { name: "Preview example", exact: true })
        .click();
      await preview
        .getByRole("option", { name: "All homepage examples", exact: true })
        .click();
      await page.waitForFunction(() => {
        const gallery = document
          .querySelector("iframe")!
          .contentDocument!.querySelector("[data-preset-examples]");
        return gallery && getComputedStyle(gallery).columnCount === "4";
      });
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      await page.waitForFunction(() => {
        const gallery = document
          .querySelector("iframe")!
          .contentDocument!.querySelector("[data-preset-examples]");
        return gallery && getComputedStyle(gallery).columnCount === "3";
      });
      await selectCreatorComponent(page, "Button");
      await preview.locator('[data-source-preview="button"]').waitFor();
      assert.equal(
        await preview
          .getByRole("combobox", { name: "Preview example", exact: true })
          .count(),
        0
      );
      await page.getByRole("button", { name: "Colors", exact: true }).click();
      await preview
        .getByRole("combobox", { name: "Preview example", exact: true })
        .waitFor();
    } finally {
      await browser.close();
    }
  }
);
