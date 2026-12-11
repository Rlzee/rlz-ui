import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";

test("Input conditional colors are editable and every variant axis can be removed and restored", { timeout: 180_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  try {
    await skipCreatorTour(page);
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=default`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    await selectCreatorComponent(page, "Input");
    await page.getByRole("button", { name: "Classes of primary", exact: true }).click();
    await page.getByRole("button", { name: "Edit classes of primary", exact: true }).click();
    await page.getByRole("tab", { name: "Raw", exact: true }).click();
    assert.ok((await page.locator(".cm-content").innerText()).includes("bg-input"));
    await page.locator(".cm-content").fill("bg-violet-600");
    await page.getByRole("button", { name: "Apply classes", exact: true }).click();
    await page.waitForFunction(() => {
      const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]')?.contentDocument;
       return frame?.querySelector('[data-preview-scenario="input"] [data-slot="input"]')?.classList.contains("bg-violet-600");
    }, undefined, { timeout: 60_000 });
    for (const name of ["primary", "secondary", "ghost"]) {
      const remove = page.getByRole("button", { name: `Remove ${name}`, exact: true });
      assert.equal(await remove.isEnabled(), true);
      await remove.click();
    }
    await page.waitForFunction((key) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      return saved?.edits.input?.variants?.variant?.length === 0;
    }, CREATOR_DRAFT_KEY);
    const frame = page.frameLocator('iframe[title="Preset playground"]');
    await frame.locator('[data-source-preview="input"]').getByText("Live preview", { exact: true }).waitFor();
    assert.equal(await frame.locator('[data-preview-group^="axis:"]').count(), 0);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), CREATOR_DRAFT_KEY);
    assert.equal(saved.edits.input.defaultVariants?.variant, undefined);
    assert.equal(saved.edits.input.defaultVariants?.unstyled, undefined);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    await selectCreatorComponent(page, "Input");
    assert.equal(await page.getByRole("button", { name: "Remove primary", exact: true }).count(), 0);
    const field = page.getByRole("textbox", { name: "New value for Variant", exact: true });
    await field.fill("brand");
    await page.locator("form").filter({ has: field }).getByRole("button", { name: "Add value", exact: true }).click();
    await frame.locator('[data-preview-scenario="variant-variant-brand"]').waitFor({ timeout: 60_000 });
    await selectCreatorComponent(page, "Dialog");
    for (const name of ["default", "bare", "bare-bottom", "bare-top"]) {
      await page.getByRole("button", { name: `Remove ${name}`, exact: true }).click();
    }
    await frame.locator('[data-source-preview="dialog"]').getByText("Live preview", { exact: true }).waitFor({ timeout: 60_000 });
    assert.equal(await frame.locator('[data-preview-status="error"]').count(), 0);
    await frame.locator('[data-preview-scenario="dialog"]').getByRole("button", { name: "Open Dialog", exact: true }).click();
    await frame.getByRole("dialog").getByRole("heading", { name: "Edit profile", exact: true }).waitFor();
    await frame.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
  } finally {
    await browser.close();
  }
});
