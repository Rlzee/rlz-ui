import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Borders exposes Original and a reset while preserving Undo/Redo",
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
      const group = editor.getByRole("group", {
        name: "Global borders",
        exact: true,
      });
      const original = group.getByRole("button", {
        name: "Original",
        exact: true,
      });
      const reset = editor.getByRole("button", {
        name: "Restore original borders",
        exact: true,
      });
      await original.waitFor();
      assert.equal(await original.getAttribute("aria-pressed"), "true");
      assert.equal(await reset.isDisabled(), true);
      await group.getByRole("button", { name: "None", exact: true }).click();
      assert.equal(await original.getAttribute("aria-pressed"), "false");
      await reset.click();
      assert.equal(await original.getAttribute("aria-pressed"), "true");
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await group.getByRole("button", { name: "None", exact: true }).waitFor();
      assert.equal(
        await group
          .getByRole("button", { name: "None", exact: true })
          .getAttribute("aria-pressed"),
        "true"
      );
      await page.getByRole("button", { name: "Redo", exact: true }).click();
      assert.equal(await original.getAttribute("aria-pressed"), "true");
      await group.getByRole("button", { name: "Bold", exact: true }).click();
      await original.click();
      assert.equal(await reset.isDisabled(), true);
    } finally {
      await browser.close();
    }
  }
);
