import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { createStore } from "jotai";
import { chromium, type Locator } from "playwright";
import { CREATOR_DRAFT_KEY, type CreatorDraft } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { creatorDraftSnapshotAtom } from "@creator/features/draft/state/creator-draft-snapshot";
import { startCreatorHistoryAtom, recordCreatorHistoryAtom } from "@creator/features/history/state/creator-history";
import { presetBuilderAtom, resetPresetAtom } from "@creator/core/state/preset-builder";

async function sharedViewport(panel: Locator) {
  const root = panel.locator("[data-workspace-scroll]");
  assert.equal(await root.count(), 1, "The shared panel owns exactly one ScrollArea");
  const viewport = root.locator('[data-slot="scroll-area-viewport"]');
  const header = panel.locator("header").first();
  await viewport.waitFor();
  const before = await header.boundingBox();
  const dimensions = await viewport.evaluate((element) => ({
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
    scrollbarWidth: getComputedStyle(element).scrollbarWidth,
  }));
  assert.ok(dimensions.scrollHeight > dimensions.height, "The test content must overflow");
  assert.equal(dimensions.scrollbarWidth, "none", "The native scrollbar is hidden");
  await viewport.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await viewport.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  assert.ok(await viewport.evaluate((element) => element.scrollTop > 0));
  const after = await header.boundingBox();
  assert.ok(Math.abs(before!.y - after!.y) <= 1, "Panel headers stay pinned while scrolling");
  const nativeScrollers = await panel.evaluate((element) =>
    [...element.querySelectorAll("*")].filter((node) => {
      if (node.getAttribute("data-slot") === "scroll-area-viewport") return false;
      const style = getComputedStyle(node);
      return ((style.overflowY === "auto" || style.overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1) ||
        ((style.overflowX === "auto" || style.overflowX === "scroll") && node.scrollWidth > node.clientWidth + 1);
    }).length
  );
  assert.equal(nativeScrollers, 0, "No nested native scroll containers");
  return viewport;
}

async function balancedIconPadding(tab: Locator) {
  const spacing = await tab.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const icon = element.querySelector("svg")!.getBoundingClientRect();
    const label = [...element.childNodes].find((node) =>
      node.nodeType === Node.TEXT_NODE && node.textContent?.trim()
    )!;
    const range = document.createRange();
    range.selectNodeContents(label);
    const text = range.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      left: icon.left - bounds.left,
      right: bounds.right - text.right,
      padding: parseFloat(style.paddingLeft),
      focusPosition: getComputedStyle(element, "::before").position,
    };
  });
  assert.ok(Math.abs(spacing.left - spacing.padding) <= 1, "No empty flex item before the tab icon");
  assert.ok(Math.abs(spacing.left - spacing.right) <= 1, "Tab contents have balanced horizontal padding");
  assert.equal(spacing.focusPosition, "absolute", "The focus ring stays outside the flex flow");
}

test("workspace panels provide shared custom scrolling, sticky headers and horizontal Diff scrolling", {
  timeout: 120_000,
}, async () => {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(startCreatorHistoryAtom, 1000);
  let now = 1000;
  store.sub(creatorDraftContentAtom, () => store.set(recordCreatorHistoryAtom, now += 1000));
  for (let index = 0; index < 20; index++)
    store.set(presetBuilderAtom, (preset) => ({ ...preset, name: `Theme ${index}` }));
  store.set(presetBuilderAtom, (preset) => ({
    ...preset,
    colors: preset.colors.map((section) => ({
      ...section,
      tokens: section.tokens.map((token) => ({ ...token, light: { ...token.light, value: "#123456" } })),
    })),
  }));
  const draft: CreatorDraft = { ...store.get(creatorDraftSnapshotAtom), version: 1, createdAt: 1000, updatedAt: now };
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  await skipCreatorTour(page);
  try {
    await page.addInitScript(({ key, raw }) => {
      if (window.top === window) localStorage.setItem(key, raw);
    }, { key: CREATOR_DRAFT_KEY, raw: JSON.stringify(draft) });
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "History", exact: true }).click();
    await balancedIconPadding(page.getByRole("tab", { name: "History", exact: true }));
    const history = page.getByRole("tabpanel", { name: "History", exact: true });
    const historyViewport = await sharedViewport(history);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Diff", exact: true }).click();
    await balancedIconPadding(page.getByRole("tab", { name: "Diff", exact: true }));
    const diff = page.getByRole("tabpanel", { name: "Diff", exact: true });
    const diffViewport = await sharedViewport(diff);
    assert.ok(await diffViewport.evaluate((element) => element.scrollWidth > element.clientWidth));
    await diffViewport.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
    assert.ok(await diffViewport.evaluate((element) => element.scrollLeft > 0));
    // Inspecting a specific action starts at its changes, not at the previous
    // global Diff's vertical/horizontal scroll position.
    await page.getByRole("tab", { name: "History", exact: true }).click();
    assert.ok(await historyViewport.evaluate((element) => element.scrollTop > 0), "Tab changes retain scroll position");
    await historyViewport.evaluate((element) => { element.scrollTop = 0; });
    await history.getByRole("button", { name: "View Diff", exact: true }).first().click();
    await diff.getByRole("heading", { name: /^Action diff/ }).waitFor();
    assert.equal(await diff.locator('[data-slot="scroll-area-viewport"]').evaluate((element) => element.scrollTop), 0);
    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    await balancedIconPadding(page.getByRole("tab", { name: "Preview", exact: true }));
    assert.equal(await page.getByRole("tab", { name: "Preview", exact: true }).locator("svg").count(), 1, "Preview has its own icon");
    assert.equal(await page.getByRole("tabpanel", { name: "Preview", exact: true }).locator("[data-workspace-scroll]").count(), 0);
    const frame = page.frameLocator('iframe[title="Preset playground"]');
    const previewScroll = frame.locator("[data-workspace-scroll]");
    await previewScroll.waitFor();
    assert.equal(await previewScroll.count(), 1, "The iframe reuses the same shared scrolling component");
    const previewViewport = previewScroll.locator('[data-slot="scroll-area-viewport"]');
    assert.equal(await previewViewport.evaluate((element) => getComputedStyle(element).scrollbarWidth), "none");
    await page.getByRole("button", { name: "Colors", exact: true }).click();
    await frame.getByRole("heading", { name: "Your interface, together.", exact: true }).waitFor();
    await frame.locator("[data-preset-examples]").waitFor();
    const examplesHeader = frame.locator("header").filter({ has: frame.getByRole("heading", { name: "Your interface, together.", exact: true }) });
    const examplesHeaderTop = (await examplesHeader.boundingBox())!.y;
    assert.ok(await previewViewport.evaluate((element) => element.scrollHeight > element.clientHeight));
    await previewViewport.evaluate((element) => { element.scrollTop = element.scrollHeight; });
    assert.ok(await previewViewport.evaluate((element) => element.scrollTop > 0));
    await previewViewport.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    assert.ok(Math.abs((await examplesHeader.boundingBox())!.y - examplesHeaderTop) <= 1, "The examples header and selectors stay visible while scrolling");
    await selectCreatorComponent(page, "Button");
    const source = frame.locator('[data-source-preview="button"]');
    await source.locator('section[aria-label="Preset preview"]').waitFor({ timeout: 90_000 });
    const sourceHeader = source.locator("header");
    assert.equal(await sourceHeader.count(), 1);
    assert.equal(await sourceHeader.evaluate((element) => getComputedStyle(element).position), "sticky");
    assert.equal(await frame.locator("[data-workspace-scroll]").count(), 1, "Source preview does not nest another scrollbar");
    await previewViewport.evaluate((element) => { element.scrollTop = 0; });
    const sourceHeaderTop = (await sourceHeader.boundingBox())!.y;
    await previewViewport.evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await previewViewport.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    assert.ok(Math.abs((await sourceHeader.boundingBox())!.y - sourceHeaderTop) <= 1, "The shared source header stays visible");
    await page.getByRole("button", { name: "Style groups", exact: true }).click();
    const groupsHeader = frame.locator("header").filter({ hasText: "Changes apply to every member" });
    await groupsHeader.waitFor();
    await frame.locator("[data-source-preview]").first().locator('section[aria-label="Preset preview"]').waitFor({ timeout: 90_000 });
    const groupsScroll = frame.locator("[data-workspace-scroll]");
    assert.equal(await groupsScroll.count(), 1, "The groups preview owns one shared scroll area");
    const groupsViewport = groupsScroll.locator('[data-slot="scroll-area-viewport"]');
    const groupsHeaderBox = (await groupsHeader.boundingBox())!;
    const groupsScrollBox = (await groupsScroll.boundingBox())!;
    assert.ok(groupsScrollBox.y >= groupsHeaderBox.y + groupsHeaderBox.height - 1, "The preview scroll area starts below the groups header");
    assert.ok(await groupsViewport.evaluate((element) => element.scrollHeight > element.clientHeight));
    await groupsScroll.hover();
    await groupsViewport.evaluate((element) => { element.scrollTop = element.scrollHeight; });
    assert.ok(await groupsViewport.evaluate((element) => element.scrollTop > 0));
    await groupsViewport.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
    assert.ok(Math.abs((await groupsHeader.boundingBox())!.y - groupsHeaderBox.y) <= 1, "The groups header stays pinned while scrolling");
    const groupsScrollbar = groupsScroll.locator('[data-slot="scroll-area-scrollbar"]').first();
    await groupsScrollbar.waitFor({ state: "attached" });
    const groupsScrollbarBox = (await groupsScrollbar.boundingBox())!;
    assert.ok(groupsScrollbarBox.y >= groupsHeaderBox.y + groupsHeaderBox.height - 1, "The scrollbar never overlaps the groups header");
  } finally {
    await browser.close();
  }
});
