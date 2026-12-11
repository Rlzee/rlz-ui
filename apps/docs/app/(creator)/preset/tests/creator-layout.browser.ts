import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium, type Page } from "playwright";
import { createStore } from "jotai";
import { CREATOR_DRAFT_KEY, type CreatorDraft } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";

const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";

async function launch() {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  return chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
}

function savedDraft(): CreatorDraft {
  const content = structuredClone(createStore().get(creatorDraftContentAtom));
  content.preset.name = "Saved responsive draft";
  return { ...content, version: 1, createdAt: 1000, updatedAt: 2000 };
}

async function seedWithoutReads(page: Page) {
  const raw = JSON.stringify(savedDraft());
  await page.addInitScript(({ key, raw }) => {
    if (window.top !== window) return;
    localStorage.setItem(key, raw);
    const getItem = Storage.prototype.getItem;
    const setItem = Storage.prototype.setItem;
    Storage.prototype.getItem = function (name) {
      if (name === key) Reflect.set(window, "__creatorDraftReads", (Reflect.get(window, "__creatorDraftReads") ?? 0) + 1);
      return getItem.call(this, name);
    };
    Storage.prototype.setItem = function (name, value) {
      if (name === key) Reflect.set(window, "__creatorDraftWrites", (Reflect.get(window, "__creatorDraftWrites") ?? 0) + 1);
      return setItem.call(this, name, value);
    };
  }, { key: CREATOR_DRAFT_KEY, raw });
  return raw;
}

test("small initial viewports show guidance without mounting the Creator or touching a saved draft", {
  timeout: 120_000,
}, async () => {
  const browser = await launch();
  try {
    for (const width of [390, 768, 1023]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await skipCreatorTour(page);
      const raw = await seedWithoutReads(page);
      let previewRequests = 0;
      page.on("request", (request) => {
        if (new URL(request.url()).pathname.startsWith("/preset/preview")) previewRequests++;
      });
      await page.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.getByRole("heading", { name: "The Creator needs a wider screen", exact: true }).waitFor();
      assert.equal(await page.getByRole("textbox", { name: "Preset name", exact: true }).count(), 0);
      assert.equal(await page.locator('iframe[title="Preset playground"]').count(), 0);
      assert.equal(await page.getByRole("button", { name: "Resume draft", exact: true }).count(), 0);
      assert.equal(previewRequests, 0);
      const access = await page.evaluate(() => ({
        reads: Reflect.get(window, "__creatorDraftReads") ?? 0,
        writes: Reflect.get(window, "__creatorDraftWrites") ?? 0,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }));
      assert.deepEqual(access, { reads: 0, writes: 0, overflow: 0 });
      assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), raw);
      assert.equal(await page.getByRole("link", { name: "Browse documentation", exact: true }).getAttribute("href"), "/docs");
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("widening starts the session, and later resizing preserves the draft, iframe and unapplied dialog text", {
  timeout: 120_000,
}, async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
  await skipCreatorTour(page);
  try {
    await seedWithoutReads(page);
    await page.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.getByRole("heading", { name: "The Creator needs a wider screen", exact: true }).waitFor();
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    assert.equal(await name.inputValue(), "Saved responsive draft");
    await name.fill("Resized draft");
    await page.frameLocator('iframe[title="Preset playground"]').getByText(
      "Your interface, together.", { exact: true }
    ).waitFor();
    await page.locator('iframe[title="Preset playground"]').evaluate((iframe) =>
      Reflect.set((iframe as HTMLIFrameElement).contentWindow!, "__creatorLayoutMarker", "same-session")
    );
    await page.getByRole("button", { name: "Preset", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Edit JSON", exact: true }).click();
    const editor = dialog.locator("textarea");
    const value = JSON.parse(await editor.inputValue());
    value.description = "Unapplied text must survive resizing";
    const pending = JSON.stringify(value, null, 2);
    await editor.fill(pending);
    for (const width of [900, 500]) {
      await page.setViewportSize({ width, height: 700 });
      await page.getByRole("heading", { name: "The Creator needs a wider screen", exact: true }).waitFor();
      assert.equal(await name.isVisible(), false, "The compressed editor is hidden");
      assert.equal(await editor.inputValue(), pending);
      assert.equal(await page.getByText(
        "Your session is preserved. Enlarge the window to pick up exactly where you left off.",
        { exact: true }
      ).isVisible(), true);
      assert.ok(await page.evaluate(() => {
        const foreground = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
        return foreground?.closest("main")?.classList.contains("fixed") &&
          document.documentElement.scrollWidth <= window.innerWidth;
      }), "The guidance covers even open dialogs without page overflow");
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    assert.equal(await editor.inputValue(), pending);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.keyboard.press("Escape");
    assert.equal(await name.inputValue(), "Resized draft");
    assert.equal(await page.getByRole("button", { name: "Resume draft", exact: true }).count(), 0);
    assert.equal(await page.locator('iframe[title="Preset playground"]').evaluate((iframe) =>
      Reflect.get((iframe as HTMLIFrameElement).contentWindow!, "__creatorLayoutMarker")
    ), "same-session");
  } finally {
    await browser.close();
  }
});

test("desktop columns adapt without page overflow and export actions stay available", {
  timeout: 120_000,
}, async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await skipCreatorTour(page);
  try {
    await page.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    await page.getByRole("button", { name: "New preset", exact: true }).click();
    await name.waitFor();
    for (const { width, height } of [
      { width: 1024, height: 768 },
      { width: 1280, height: 720 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(() => {
        const explorer = document.querySelector('[data-slot="sidebar-gap"]')!;
        const width = explorer.getBoundingClientRect().width;
        const target = Math.min(256, Math.max(176, window.innerWidth * 0.15));
        return Math.abs(width - target) <= 1;
      });
      const layout = await page.evaluate(() => {
        const explorer = document.querySelector('[data-slot="sidebar-gap"]')!.getBoundingClientRect();
        const properties = document.querySelector("aside")!.getBoundingClientRect();
        const preview = document.getElementById("playground")!.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          overflowY: document.documentElement.scrollHeight - window.innerHeight,
          propertiesWidth: properties.width,
          previewWidth: preview.width,
          bottom: preview.bottom,
          explorerRight: explorer.right,
          previewLeft: preview.left,
          previewRight: preview.right,
          propertiesLeft: properties.left,
          propertiesRight: properties.right,
        };
      });
      assert.ok(layout.overflowX <= 1, `No horizontal page overflow at ${width}px: ${JSON.stringify(layout)}`);
      assert.ok(layout.overflowY <= 1, `No vertical page overflow at ${height}px: ${JSON.stringify(layout)}`);
      assert.ok(layout.propertiesWidth >= 320 && layout.propertiesWidth <= 400);
      assert.ok(layout.previewWidth >= 500);
      assert.ok(layout.bottom <= height);
      assert.ok(layout.explorerRight <= layout.previewLeft + 1, "Explorer stays to the left of the canvas");
      assert.ok(layout.previewRight <= layout.propertiesLeft + 1, "Properties stay to the right of the canvas");
      assert.ok(layout.propertiesRight <= width, "Properties fit inside the viewport");
      const modes = await page.getByRole("tablist", { name: "Creator mode", exact: true }).boundingBox();
      assert.ok(Math.abs(modes!.x + modes!.width / 2 - width / 2) <= 1, `Editing modes stay centered at ${width}px`);
      assert.equal(await page.getByRole("tab", { name: "AI editor (coming soon)", exact: true }).isDisabled(), true);
      if (width >= 1280) {
        const actions = await page.getByRole("button", { name: "Help", exact: true }).boundingBox();
        assert.ok(modes!.x + modes!.width <= actions!.x, "Mode selector does not overlap actions");
      }
      for (const action of ["Preset", "CSS", "Install"])
        assert.equal(await page.getByRole("button", { name: action, exact: true }).isVisible(), true);
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await name.fill("A very long preset name ".repeat(30));
    const nameBounds = await name.boundingBox();
    const installBounds = await page.getByRole("button", { name: "Install", exact: true }).boundingBox();
    assert.ok(nameBounds!.x + nameBounds!.width < installBounds!.x);
    assert.ok(installBounds!.x + installBounds!.width <= 1024);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  } finally {
    await browser.close();
  }
});

test("a large touch screen is not rejected by user agent, and preview pages stay accessible on small screens", {
  timeout: 120_000,
}, async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      isMobile: true,
      hasTouch: true,
      userAgent: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
    });
    const tablet = await context.newPage();
    await skipCreatorTour(tablet);
    await tablet.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await tablet.getByRole("button", { name: "New preset", exact: true }).click();
    await tablet.getByRole("textbox", { name: "Preset name", exact: true }).waitFor();
    const preview = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await preview.goto(`${baseUrl}/preset/preview`, { waitUntil: "domcontentloaded" });
    await preview.getByRole("heading", { name: "Open preview from the Creator", exact: true }).waitFor();
    assert.equal(await preview.getByRole("heading", { name: "The Creator needs a wider screen", exact: true }).count(), 0);
  } finally {
    await browser.close();
  }
});
