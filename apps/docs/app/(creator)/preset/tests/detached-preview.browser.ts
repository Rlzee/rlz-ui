import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { selectCreatorComponent } from "./helpers/creator-explorer";

test("Open preview uses the dedicated page, stays live after reload and never writes the draft", {
  timeout: 120_000,
}, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(context);
  // Record draft writes in each document independently. Previews must stay readers.
  await context.addInitScript((key) => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) Reflect.set(window, "__previewDraftWrites", (Reflect.get(window, "__previewDraftWrites") ?? 0) + 1);
      return setItem.call(this, name, value);
    };
  }, CREATOR_DRAFT_KEY);
  const creator = await context.newPage();
  const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
  try {
    await creator.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await creator.getByRole("button", { name: "New preset", exact: true }).click();
    const name = creator.getByRole("textbox", { name: "Preset name", exact: true });
    await name.waitFor();
    assert.equal(await creator.getByRole("button", { name: "Toggle full screen", exact: true }).count(), 0);
    await creator.getByRole("button", { name: "Colors", exact: true }).click();
    const initialRaw = await creator.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY);
    const popup = context.waitForEvent("page");
    await creator.getByRole("link", { name: "Open preview", exact: true }).click();
    const preview = await popup;
    await preview.getByRole("heading", { name: "Live preview", exact: true }).waitFor();
    assert.equal(new URL(preview.url()).pathname, "/preset/preview");
    assert.ok(new URL(preview.url()).hash.startsWith("#creator="));
    assert.equal(await preview.evaluate(() => window.opener), null);
    await preview.getByText("Connected · Preview only", { exact: true }).waitFor();
    assert.equal(await creator.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), initialRaw);
    assert.equal(await preview.getByRole("textbox", { name: "Preset name", exact: true }).count(), 0);

    await name.fill("Detached theme");
    await preview.getByText("Detached theme", { exact: true }).waitFor();
    await creator.getByRole("button", { name: "Base", exact: true }).click();
    const embedded = creator.frameLocator('iframe[title="Preset playground"]');
    await embedded.getByRole("heading", { name: "Your interface, together.", exact: true }).waitFor();
    await preview.getByRole("heading", { name: "Your interface, together.", exact: true }).waitFor();
    await creator.getByRole("button", { name: "Preset", exact: true }).click();
    const dialog = creator.getByRole("dialog");
    await dialog.getByRole("button", { name: "Edit JSON", exact: true }).click();
    const editor = dialog.locator("textarea");
    const preset = JSON.parse(await editor.inputValue());
    preset.base.layout.radius = 2.25;
    await editor.fill(JSON.stringify(preset, null, 2));
    await dialog.getByRole("button", { name: "Apply", exact: true }).click();
    await creator.keyboard.press("Escape");
    await preview.waitForFunction(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--radius").trim() === "2.25rem"
    );
    const wasDark = await preview.evaluate(() => document.documentElement.classList.contains("dark"));
    await creator.getByRole("button", { name: "Toggle theme", exact: true }).click();
    await preview.waitForFunction((dark) => document.documentElement.classList.contains("dark") === dark, !wasDark);
    await preview.reload();
    await preview.getByText("Detached theme", { exact: true }).waitFor();
    await preview.getByText("Connected · Preview only", { exact: true }).waitFor();
    assert.equal(await preview.evaluate(() => Reflect.get(window, "__previewDraftWrites") ?? 0), 0);

    // Malformed data on the correct channel must not crash the preview.
    await creator.evaluate(() => {
      const link = document.querySelector<HTMLAnchorElement>('a[aria-label="Open preview"]')!;
      const session = new URLSearchParams(new URL(link.href).hash.slice(1)).get("creator");
      const channel = new BroadcastChannel(`rlz:creator-preview:v1:${session}`);
      channel.postMessage({ type: "rlz:playground:state", state: null });
      channel.close();
    });
    await creator.getByRole("button", { name: "Add", exact: true }).and(creator.locator('[data-slot="menu-trigger"]')).click();
    await creator.getByRole("menuitem", { name: "History", exact: true }).click();
    await name.fill("Still connected");
    await preview.getByText("Still connected", { exact: true }).waitFor();
    // The publisher stays mounted even while another workspace tab is active.
    await creator.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
    await preview.getByText("Disconnected · Showing the last received preview", { exact: true }).waitFor();
    await preview.getByRole("button", { name: "Reconnect", exact: true }).click();
    await preview.getByText("Connected · Preview only", { exact: true }).waitFor();
    await creator.close();
    await preview.getByText("Disconnected · Showing the last received preview", { exact: true }).waitFor();
    await preview.getByText("Still connected", { exact: true }).waitFor();
    assert.equal(await preview.evaluate(() => Reflect.get(window, "__previewDraftWrites") ?? 0), 0);

    const direct = await context.newPage();
    await direct.goto(`${baseUrl}/preset/preview`, { waitUntil: "domcontentloaded" });
    await direct.getByRole("heading", { name: "Open preview from the Creator", exact: true }).waitFor();
    assert.equal(await direct.evaluate(() => Reflect.get(window, "__previewDraftWrites") ?? 0), 0);
  } finally {
    await browser.close();
  }
});

test("detached previews are isolated between Creator tabs", { timeout: 120_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(context);
  const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
  try {
    const first = await context.newPage();
    await first.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded" });
    await first.getByRole("button", { name: "New preset", exact: true }).click();
    await first.getByRole("button", { name: "Base", exact: true }).click();
    const firstPopup = context.waitForEvent("page");
    await first.getByRole("link", { name: "Open preview", exact: true }).click();
    const firstPreview = await firstPopup;
    await firstPreview.getByRole("heading", { name: "Your interface, together.", exact: true }).waitFor();

    const second = await context.newPage();
    await second.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded" });
    await second.getByRole("button", { name: "New preset", exact: true }).click();
    await second.getByRole("button", { name: "Colors", exact: true }).click();
    const secondPopup = context.waitForEvent("page");
    await second.getByRole("link", { name: "Open preview", exact: true }).click();
    const secondPreview = await secondPopup;
    const colorHeading = "Your interface, together.";
    await secondPreview.getByRole("heading", { name: colorHeading, exact: true }).waitFor();
    assert.notEqual(new URL(firstPreview.url()).hash, new URL(secondPreview.url()).hash);
    assert.equal(await firstPreview.getByRole("heading", { name: colorHeading, exact: true }).count(), 1);
    await second.getByRole("button", { name: "Base", exact: true }).click();
    await secondPreview.getByRole("heading", { name: colorHeading, exact: true }).waitFor();
    await selectCreatorComponent(first, "Button");
    await firstPreview.locator('[data-source-preview="button"]').waitFor();
    assert.equal(await secondPreview.locator('[data-source-preview="button"]').count(), 0);
    assert.equal(await secondPreview.getByRole("heading", { name: colorHeading, exact: true }).count(), 1);
    assert.equal(await first.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), null);
  } finally {
    await browser.close();
  }
});

test("without BroadcastChannel the iframe still works and detached preview fails gracefully", {
  timeout: 120_000,
}, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(context);
  await context.addInitScript(() => Object.defineProperty(window, "BroadcastChannel", { value: undefined }));
  const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
  try {
    const page = await context.newPage();
    await page.goto(`${baseUrl}/preset/create?preset=default`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Colors", exact: true }).click();
    assert.equal(await page.getByRole("button", { name: "Open preview", exact: true }).isDisabled(), true);
    await page.frameLocator('iframe[title="Preset playground"]')
      .getByRole("heading", { name: "Your interface, together.", exact: true }).waitFor();
    const preview = await context.newPage();
    await preview.goto(`${baseUrl}/preset/preview#creator=0bf3eed1-7770-43da-9277-ddc63c618741`, { waitUntil: "domcontentloaded" });
    await preview.getByRole("heading", { name: "Live preview is unavailable", exact: true }).waitFor();
  } finally {
    await browser.close();
  }
});
