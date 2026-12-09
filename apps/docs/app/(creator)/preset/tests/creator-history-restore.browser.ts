import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { CREATOR_DRAFT_KEY } from "../lib/creator-draft";

test("restore requires confirmation, is undoable, persists and works from action Diff and fullscreen", {
  timeout: 120_000,
}, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(page);
  try {
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=default`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    const description = page.getByRole("textbox", { name: "Description", exact: true });
    await name.waitFor();
    const originalName = await name.inputValue();
    const originalDescription = await description.inputValue();
    await name.fill("First version");
    await description.fill("Latest description");
    await name.fill("Latest version");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "History", exact: true }).click();
    const history = page.getByRole("tabpanel", { name: "History", exact: true });
    const target = history.locator("li").filter({
      has: page.getByText(`${originalName} → First version`, { exact: true }),
    });
    const openRestore = target.getByRole("button", { name: "Restore this version", exact: true });
    const dialog = page.getByRole("alertdialog");
    await openRestore.click();
    await dialog.getByRole("heading", { name: "Restore this version?", exact: true }).waitFor();
    assert.equal(await dialog.getByRole("button", { name: "Cancel", exact: true }).evaluate((element) => element === document.activeElement), true);
    await page.keyboard.press("Control+z");
    assert.equal(await page.locator('input[aria-label="Preset name"]').inputValue(), "Latest version", "The dialog owns shortcuts while open");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    assert.equal(await name.inputValue(), "Latest version");
    assert.equal(await history.getByRole("heading", { name: "Version restored", exact: true }).count(), 0);

    await openRestore.click();
    await dialog.getByRole("button", { name: "Restore version", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await name.inputValue(), "First version");
    assert.equal(await description.inputValue(), originalDescription);
    await history.locator("li[aria-current=step]").getByRole("heading", { name: "Version restored", exact: true }).waitFor();
    assert.equal(await target.count(), 1, "Previously applied steps remain in History");
    await page.keyboard.press("Control+z");
    assert.equal(await name.inputValue(), "Latest version");
    assert.equal(await description.inputValue(), "Latest description");
    await page.keyboard.press("Control+Shift+Z");
    assert.equal(await name.inputValue(), "First version");

    // Restore from the inspected action while a redo branch exists.
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await target.getByRole("button", { name: "View Diff", exact: true }).click();
    const diff = page.getByRole("tabpanel", { name: "Diff", exact: true });
    await diff.getByRole("button", { name: "Restore this version", exact: true }).click();
    await dialog.getByText(/clears the currently undone steps/).waitFor();
    await dialog.getByRole("button", { name: "Restore version", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await name.inputValue(), "First version");
    assert.equal(await page.getByRole("button", { name: "Redo", exact: true }).isDisabled(), true);
    await diff.getByRole("heading", { name: /^Changes/ }).waitFor();
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).review?.history?.present.kind === "restore";
    }, CREATOR_DRAFT_KEY);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), CREATOR_DRAFT_KEY);
    assert.equal(saved.review.baseline.preset.name, originalName);

    await page.reload();
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    assert.equal(await name.inputValue(), "First version");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    assert.equal(await name.inputValue(), "Latest version");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "History", exact: true }).click();
    await page.getByRole("button", { name: "Toggle full screen", exact: true }).click();
    await page.waitForFunction(() => Boolean(document.fullscreenElement));
    await openRestore.click();
    await dialog.waitFor();
    assert.equal(await dialog.evaluate((element) => document.fullscreenElement?.contains(element)), true);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    assert.equal(await name.inputValue(), "Latest version");
    await page.evaluate(() => document.exitFullscreen());
  } finally {
    await browser.close();
  }
});
