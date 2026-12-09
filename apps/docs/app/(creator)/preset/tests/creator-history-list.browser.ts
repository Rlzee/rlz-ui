import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

test("History lists timed actions, follows undo/redo and coexists with Diff", {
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
    await name.waitFor();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "History", exact: true }).click();
    const history = page.getByRole("tabpanel", { name: "History", exact: true });
    await history.getByRole("heading", { name: "No changes yet", exact: true }).waitFor();
    await history.getByRole("heading", { name: "Session started", exact: true }).waitFor();
    assert.equal(await history.locator("li[aria-current=step]").count(), 1);
    assert.equal(await history.locator("time[datetime]").count(), 1);

    await name.fill("History theme");
    await history.getByRole("heading", { name: "Preset renamed", exact: true }).waitFor();
    const rename = history.locator("li[aria-current=step]");
    assert.ok((await rename.innerText()).includes("History theme"));
    assert.ok(await rename.locator("time").getAttribute("datetime"));
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await history.getByText("Undone", { exact: true }).waitFor();
    assert.ok((await history.locator("li[aria-current=step]").innerText()).includes("Session started"));
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    assert.equal(await history.getByText("Undone", { exact: true }).count(), 0);

    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await history.getByRole("heading", { name: "Preset reset", exact: true }).waitFor();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await name.fill("New branch");
    assert.equal(await history.getByRole("heading", { name: "Preset reset", exact: true }).count(), 0);

    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Diff", exact: true }).click();
    await page.getByRole("tabpanel", { name: "Diff", exact: true }).waitFor();
    await page.getByRole("tab", { name: "History", exact: true }).click();
    assert.ok((await history.innerText()).includes("New branch"));
    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    await page.getByRole("tab", { name: "History", exact: true }).click();
    await page.getByRole("button", { name: "Close History", exact: true }).click();
    assert.equal(await page.getByRole("tab", { name: "History", exact: true }).count(), 0);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "History", exact: true }).click();
    assert.ok((await history.innerText()).includes("New branch"));
    assert.equal(await page.getByRole("tab", { name: "History", exact: true }).count(), 1);
    assert.equal(await history.locator("li[aria-current=step]").getByRole("button", {
      name: "Restore this version", exact: true,
    }).isDisabled(), true, "The current version cannot be restored onto itself");
  } finally {
    await browser.close();
  }
});
