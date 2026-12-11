import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";

test("Creator edits a part directly while CVA variants retain priority", { timeout: 120_000 }, async () => {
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
    await selectCreatorComponent(page, "Button");
    assert.equal(await page.getByRole("combobox", { name: /class layer/ }).count(), 0);
    await page.getByRole("button", { name: "Classes", exact: true }).click();
    await page.locator('#editor-component button[title="button"]').click();
    await page.getByRole("button", { name: "Edit classes of Button", exact: true }).click();
    const grouped = page.getByRole("region", { name: "Grouped Tailwind classes" });
    await grouped.waitFor();
    await grouped.getByRole("button", { name: "Edit inline-flex", exact: true }).click();
    await grouped.getByRole("textbox", { name: "Edit inline-flex", exact: true }).fill("inline-grid");
    await grouped.getByRole("textbox", { name: "Edit inline-flex", exact: true }).press("Enter");
    await grouped.getByRole("button", { name: "Remove inline-grid", exact: true }).click();
    const explorer = page.getByRole("region", { name: "Tailwind class explorer" });
    await explorer.getByRole("button", { name: "Insert ui-title", exact: true }).waitFor();
    await explorer.getByRole("tab", { name: "Preset utility", exact: true }).click();
    await explorer.getByRole("textbox", { name: "Search Tailwind classes" }).fill("state-focus-ring");
    await explorer.getByRole("button", { name: "Insert state-focus-ring", exact: true }).click();
    await grouped.getByRole("button", { name: "Edit state-focus-ring", exact: true }).waitFor();
    await page.getByRole("tab", { name: "Raw", exact: true }).click();
    assert.ok((await page.locator(".cm-content").innerText()).includes("state-focus-ring"));
    await page.locator(".cm-content").fill("hover:ui-t");
    await page.locator(".cm-content").press("End");
    await page.locator(".cm-content").press("Control+Space");
    await page.locator(".cm-tooltip-autocomplete").getByRole("option").filter({ hasText: "hover:ui-title" }).waitFor();
    await page.locator(".cm-content").press("Escape");
    await page.locator(".cm-content").fill("inline-flex items-center rounded-full bg-[#123abc]");
    await page.getByRole("button", { name: "Apply classes", exact: true }).click();
    await page.waitForFunction((key) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      return saved?.edits.button?.partClasses?.Root?.includes("rounded-full");
    }, CREATOR_DRAFT_KEY);
    await page.waitForFunction(() => {
      const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]')?.contentDocument;
      return frame?.querySelector('[data-preview-scenario="button"] button')?.classList.contains("rounded-full");
    }, undefined, { timeout: 60_000 });
    const defaultButton = page.frameLocator('iframe[title="Preset playground"]').locator('[data-preview-scenario="button"] button');
    const classes = (await defaultButton.getAttribute("class"))!.split(/\s+/);
    assert.ok(classes.includes("bg-primary"), "Variants override the shared part base");
    assert.ok(!classes.includes("bg-[#123abc]"));
    await page.getByRole("button", { name: "Preset", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Edit JSON", exact: true }).click();
    const exported = JSON.parse(await dialog.locator("textarea").inputValue());
    assert.ok(exported.components.button.partClasses.Root.includes("rounded-full"));
    assert.equal(exported.components.button.baseClasses, undefined);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    await selectCreatorComponent(page, "Button");
    await page.getByRole("button", { name: "Classes", exact: true }).click();
    await page.locator('#editor-component button[title="button"]').click();
    await page.getByRole("button", { name: "Edit classes of Button", exact: true }).click();
    await page.getByRole("tab", { name: "Raw", exact: true }).click();
    assert.ok((await page.locator(".cm-content").innerText()).includes("rounded-full"));
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    const row = page.locator('#editor-component button[title="button"]').locator("..");
    await row.getByRole("button", { name: "Reset", exact: true }).click();
    await page.waitForFunction((key) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      return saved && saved.edits.button?.partClasses?.Root === undefined;
    }, CREATOR_DRAFT_KEY);
  } finally {
    await browser.close();
  }
});
