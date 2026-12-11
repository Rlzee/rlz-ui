import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";

test("View Diff opens the exact historical action, including undone actions, without restoring anything", {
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
    await name.fill("Historical theme");
    await description.fill("Later detail");
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).preset.description === "Later detail";
    }, CREATOR_DRAFT_KEY);
    const saved = await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "History", exact: true }).click();
    const history = page.getByRole("tabpanel", { name: "History", exact: true });
    const rename = history.locator("li").filter({
      has: page.getByRole("heading", { name: "Preset renamed", exact: true }),
    });
    await rename.getByRole("button", { name: "View Diff", exact: true }).click();
    const diff = page.getByRole("tabpanel", { name: "Diff", exact: true });
    await diff.getByRole("heading", { name: /^Action diff/ }).waitFor();
    assert.ok((await diff.locator("table").innerText()).includes("Historical theme"));
    assert.equal((await diff.locator("table").innerText()).includes("Later detail"), false);
    assert.equal(await name.inputValue(), "Historical theme");
    assert.equal(await description.inputValue(), "Later detail");
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), saved);
    await diff.getByRole("button", { name: "All changes", exact: true }).click();
    await diff.getByRole("heading", { name: /^Changes/ }).waitFor();
    assert.ok((await diff.locator("table").innerText()).includes("Later detail"));
    await page.getByRole("tab", { name: "History", exact: true }).click();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    const undone = history.locator("li").filter({
      has: page.getByRole("heading", { name: "Description updated", exact: true }),
    });
    await undone.getByText("Undone", { exact: true }).waitFor();
    await undone.getByRole("button", { name: "View Diff", exact: true }).click();
    await diff.getByRole("heading", { name: /^Action diff/ }).waitFor();
    assert.ok((await diff.locator("table").innerText()).includes("Later detail"));
    assert.notEqual(await description.inputValue(), "Later detail");
    assert.equal(await page.getByRole("button", { name: "Redo", exact: true }).isEnabled(), true);
    await diff.getByRole("button", { name: "Back to History", exact: true }).click();
    await undone.getByText("Undone", { exact: true }).waitFor();
    await undone.getByRole("button", { name: "View Diff", exact: true }).click();
    // Dropping the viewed redo branch returns to the real draft comparison.
    await description.fill("New branch");
    await diff.getByRole("heading", { name: /^Changes/ }).waitFor();
    assert.ok((await diff.locator("table").innerText()).includes("New branch"));
    assert.equal(await page.getByRole("button", { name: "Redo", exact: true }).isDisabled(), true);
  } finally {
    await browser.close();
  }
});
