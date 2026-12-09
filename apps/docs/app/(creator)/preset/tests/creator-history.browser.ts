import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

test("history buttons, shortcuts and reset work together without replacing text undo", {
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
      timeout: 120_000,
    });
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    const undo = page.getByRole("button", { name: "Undo", exact: true });
    const redo = page.getByRole("button", { name: "Redo", exact: true });
    await name.waitFor();
    assert.equal(await undo.isDisabled(), true);
    assert.equal(await redo.isDisabled(), true);
    const original = await name.inputValue();
    await name.fill("History theme");
    await undo.click();
    assert.equal(await name.inputValue(), original);
    await redo.click();
    assert.equal(await name.inputValue(), "History theme");
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    assert.equal(await name.inputValue(), original);
    await undo.click();
    assert.equal(await name.inputValue(), "History theme");

    await page.keyboard.press("Control+Shift+Z");
    assert.equal(await name.inputValue(), original);
    await page.keyboard.press("Control+z");
    assert.equal(await name.inputValue(), "History theme");
    await page.keyboard.press("Control+y");
    assert.equal(await name.inputValue(), original);

    await undo.click();
    await name.fill("New branch");
    assert.equal(await redo.isDisabled(), true);
    // A text field owns Ctrl+Z: the Creator's history must not advance.
    await name.press("Control+z");
    assert.equal(await redo.isDisabled(), true);
  } finally {
    await browser.close();
  }
});
