import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { CREATOR_DRAFT_KEY } from "../lib/creator-draft";

test("variants remain distinct in the coss preview and editing rows never applies a variant", { timeout: 120_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  try {
    await skipCreatorTour(page);
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=coss`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).preset.name === "coss-inspired";
    }, CREATOR_DRAFT_KEY);
    await page.getByRole("button", { name: "Button", exact: true }).click();
    const frame = page.frameLocator('iframe[title="Preset playground"]');
    const variantScenario = (value: string) => frame.locator(`[data-preview-scenario="variant-variant-${value}"]`);
    await variantScenario("outline").getByRole("button").waitFor({ timeout: 60_000 });
    await frame.getByRole("combobox", { name: "Preview scenario" }).click();
    assert.equal(await frame.getByRole("option", { name: "Variant", exact: true }).count(), 1);
    assert.equal(await frame.getByRole("option", { name: "Size", exact: true }).count(), 1);
    assert.equal(await frame.getByRole("option", { name: "Variant: primary", exact: true }).count(), 0);
    await frame.getByRole("option", { name: "Variant", exact: true }).click();
    assert.equal(await frame.locator('[data-preview-group="axis:variant"]').count(), 1);
    assert.equal(await frame.locator('[data-preview-group="axis:size"]').count(), 0);
    await frame.getByRole("combobox", { name: "Preview scenario" }).click();
    await frame.getByRole("option", { name: "All", exact: true }).click();
    const iconSmall = frame.locator('[data-preview-scenario="variant-size-icon-sm"]');
    assert.equal(await iconSmall.getByRole("button").locator("svg").count(), 1);
    assert.equal(await iconSmall.getByRole("button").innerText(), "");
    const loadingButton = frame.locator('[data-preview-scenario="button-loading"]').getByRole("button");
    const idleWidth = await loadingButton.evaluate((button) => button.getBoundingClientRect().width);
    await loadingButton.click();
    const spinner = loadingButton.locator('[data-slot="button-loading-indicator"]');
    await spinner.waitFor();
    const loadingLayout = await spinner.evaluate((indicator) => {
      const button = indicator.closest("button")!;
      const parent = button.getBoundingClientRect();
      const icon = indicator.getBoundingClientRect();
      return {
        dx: Math.abs(icon.x + icon.width / 2 - parent.x - parent.width / 2),
        dy: Math.abs(icon.y + icon.height / 2 - parent.y - parent.height / 2),
        width: parent.width,
        position: getComputedStyle(indicator).position,
        textColor: getComputedStyle(button).color,
        iconColor: getComputedStyle(indicator).color,
      };
    });
    assert.equal(loadingLayout.position, "absolute");
    assert.ok(loadingLayout.dx < 1 && loadingLayout.dy < 1, JSON.stringify(loadingLayout));
    assert.ok(Math.abs(loadingLayout.width - idleWidth) < 1, "Loading preserves button width");
    assert.equal(loadingLayout.textColor, "rgba(0, 0, 0, 0)");
    assert.notEqual(loadingLayout.iconColor, loadingLayout.textColor);
    for (const name of ["secondary", "outline", "ghost", "link", "destructive"]) {
      const classes = (await variantScenario(name).getByRole("button").getAttribute("class"))!.split(/\s+/);
      assert.ok(!classes.includes("bg-primary"), `${name} uses its own variant`);
    }
    const before = await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY);
    await page.getByRole("textbox", { name: "Rename outline", exact: true }).click();
    await page.getByRole("textbox", { name: "Rename outline", exact: true }).press("Enter");
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), before);
    const primaryDefault = page.getByRole("checkbox", { name: "Default Variant: default", exact: true });
    const outlineDefault = page.getByRole("checkbox", { name: "Default Variant: outline", exact: true });
    assert.equal(await primaryDefault.isChecked(), true);
    await outlineDefault.check();
    assert.equal(await primaryDefault.isChecked(), false);
    assert.equal(await outlineDefault.isChecked(), true);
    await page.waitForFunction(() => {
      const document = window.document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]')?.contentDocument;
      return document?.querySelector('[data-preview-scenario="button"] [data-slot="button"]')?.classList.contains("bg-popover");
    }, undefined, { timeout: 60_000 });
    assert.ok((await variantScenario("default").getByRole("button").getAttribute("class"))!.split(/\s+/).includes("bg-primary"));
    await page.getByRole("button", { name: "Preset", exact: true }).click();
    const jsonDialog = page.getByRole("dialog");
    await jsonDialog.getByRole("button", { name: "Edit JSON", exact: true }).click();
    const exported = JSON.parse(await jsonDialog.locator("textarea").inputValue());
    assert.equal(exported.components.button.defaultVariants.variant, "outline");
    await jsonDialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.keyboard.press("Escape");
    const newVariant = page.getByRole("textbox", { name: "New value for Variant", exact: true });
    await newVariant.fill("brand");
    await page.locator("form").filter({ has: newVariant }).getByRole("button", { name: "Add value", exact: true }).click();
    await variantScenario("brand").getByRole("heading", { name: "brand", exact: true }).waitFor({ timeout: 60_000 });
    const renamePrimary = page.getByRole("textbox", { name: "Rename default", exact: true }).first();
    await renamePrimary.fill("renamed");
    await renamePrimary.press("Enter");
    await variantScenario("renamed").getByRole("button").waitFor({ timeout: 60_000 });
    assert.equal(await variantScenario("default").count(), 0);
    for (const value of ["secondary", "outline", "ghost", "link", "destructive", "brand"]) {
      assert.equal(await variantScenario(value).count(), 1, `${value} survives a rename`);
    }
    await page.getByRole("button", { name: "Remove link", exact: true }).click();
    await variantScenario("link").waitFor({ state: "detached", timeout: 60_000 });
    assert.equal(await variantScenario("outline").count(), 1);
    assert.equal(await variantScenario("renamed").count(), 1);
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).edits.button.variants?.variant?.some((option: { value: string }) => option.value === "brand");
    }, CREATOR_DRAFT_KEY);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), CREATOR_DRAFT_KEY);
    assert.equal(saved.edits.button.props?.variant, undefined, "Adding a value does not create a selection");
    assert.equal(saved.edits.button.defaultVariants.variant, "outline");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    await page.getByRole("button", { name: "Button", exact: true }).click();
    assert.equal(await outlineDefault.isChecked(), true);
    await variantScenario("brand").getByRole("heading", { name: "brand", exact: true }).waitFor({ timeout: 60_000 });
    await variantScenario("renamed").getByRole("button").waitFor();
    await page.getByRole("button", { name: "Dialog", exact: true }).click();
    const updated = page.waitForResponse((response) =>
      response.url().endsWith("/preset/preview/source/compile") &&
      response.request().postDataJSON()?.edits?.dialog?.defaultVariants?.variant === "bare"
    );
    await page.getByRole("checkbox", { name: "Default Variant: bare", exact: true }).check();
    assert.equal((await updated).status(), 200);
    await frame.locator('[data-source-preview="dialog"]').getByText("Live preview", { exact: true }).waitFor({ timeout: 60_000 });
    await frame.locator('[data-preview-scenario="dialog"]').getByRole("button", { name: "Open Dialog", exact: true }).click();
    const popup = frame.getByRole("dialog");
    await popup.waitFor();
    assert.ok(!(await popup.locator('[data-slot="dialog-header"]').getAttribute("class"))!.split(/\s+/).includes("border-b"), "The new context default reaches compound parts without requiring a manual preview reset");
    await popup.getByRole("button", { name: "Cancel", exact: true }).click();
  } finally {
    await browser.close();
  }
});
