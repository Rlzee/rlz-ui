import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { CREATOR_TOUR_KEY, CREATOR_TOUR_STEPS } from "../lib/creator-tour";
import { CREATOR_DRAFT_KEY } from "../lib/creator-draft";
import { createStore } from "jotai";
import { creatorDraftContentAtom } from "../state/creator-draft";

test("the first-visit tour is skippable, replayable and leaves the preset unchanged", { timeout: 120_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "no-preference",
    });
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    const dialog = page.getByRole("dialog");
    await page.getByRole("button", { name: "New preset", exact: true }).click();
    await dialog.getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title, exact: true }).waitFor();
    const highlight = page.locator("[data-creator-tour-highlight]");
    await highlight.waitFor();
    const baseTransition = await dialog.evaluate((element) => ({
      properties: getComputedStyle(element).transitionProperty,
      duration: getComputedStyle(element).transitionDuration,
    }));
    assert.ok(baseTransition.properties.includes("scale"));
    assert.ok(baseTransition.properties.includes("opacity"));
    assert.equal(baseTransition.duration, "0.2s", "Keep the shared Dialog's opening/closing duration");
    const initialCardLeft = await dialog.evaluate((element) => parseFloat(getComputedStyle(element).left));
    const name = page.getByRole("textbox", { name: "Preset name", includeHidden: true });
    const initialName = await name.inputValue();
    const initialDraft = await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY);
    for (let i = 0; i < CREATOR_TOUR_STEPS.length; i++) {
      const step = CREATOR_TOUR_STEPS[i];
      await dialog.getByRole("heading", { name: step.title, exact: true }).waitFor();
      await page.locator(`[data-creator-tour-highlight="${step.target}"]`).waitFor();
      if (i === 1) {
        await dialog.getByRole("button", { name: "Previous", exact: true }).click();
        await dialog.getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title, exact: true }).waitFor();
        await dialog.getByRole("button", { name: "Next", exact: true }).click();
      }
      await dialog.getByRole("button", { name: i === CREATOR_TOUR_STEPS.length - 1 ? "Finish" : "Next", exact: true }).click();
      if (i === 0) {
        await page.waitForFunction((initialCardLeft) => {
          const element = document.querySelector("[data-creator-tour-highlight]");
          const origin = document.querySelector('[data-creator-tour="explorer"]')!.getBoundingClientRect();
          const target = document.querySelector('[data-creator-tour="properties"]')!.getBoundingClientRect();
          const popup = document.querySelector('[role="dialog"]')!;
          const left = element?.getBoundingClientRect().left ?? 0;
          const cardLeft = parseFloat(getComputedStyle(popup).left);
          return element?.getAttribute("data-creator-tour-highlight") === "properties" &&
            left > origin.left + 1 && left < target.left - 1 &&
            cardLeft > initialCardLeft + 1 && cardLeft < target.right + 24 - 1;
        }, initialCardLeft);
        await page.waitForFunction(() => {
          const element = document.querySelector("[data-creator-tour-highlight]")!;
          const target = document.querySelector('[data-creator-tour="properties"]')!.getBoundingClientRect();
          return Math.abs(element.getBoundingClientRect().left - target.left) < 0.5;
        });
      }
    }
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await name.inputValue(), initialName);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), initialDraft);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_TOUR_KEY), "seen");
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await dialog.getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title }).waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await dialog.getByRole("button", { name: "Next", exact: true }).click();
    await page.waitForFunction(() => {
      const highlight = document.querySelector("[data-creator-tour-highlight]")!;
      const target = document.querySelector('[data-creator-tour="properties"]')!.getBoundingClientRect();
      return Math.abs(highlight.getBoundingClientRect().left - target.left) < 0.5;
    });
    assert.equal(await dialog.evaluate((element) => getComputedStyle(element).transitionDuration), "0.2s");
    assert.equal(await dialog.locator('[data-slot="dialog-header"]').evaluate(
      (element) => getComputedStyle(element).animationName
    ), "none");
    await dialog.getByRole("button", { name: "Skip tour", exact: true }).click();
    await dialog.waitFor({ state: "hidden" });
    await page.reload();
    const resume = page.getByRole("button", { name: "Resume draft", exact: true });
    if (await resume.isVisible()) await resume.click();
    else await page.getByRole("button", { name: "New preset", exact: true }).click();
    await page.getByRole("button", { name: "Help", exact: true }).waitFor();
    assert.equal(await page.locator("[data-creator-tour-highlight]").count(), 0);
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await dialog.getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title }).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  } finally {
    await browser.close();
  }
});

test("the tour waits for the draft decision and remembers a skipped visit", { timeout: 120_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const content = structuredClone(createStore().get(creatorDraftContentAtom));
    content.preset.name = "My saved preset";
    await page.addInitScript(({ key, raw }) => {
      localStorage.setItem(key, raw);
    }, {
      key: CREATOR_DRAFT_KEY,
      raw: JSON.stringify({ ...content, version: 1, createdAt: 1000, updatedAt: 2000 }),
    });
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    await page.getByRole("heading", { name: "Recently edited", exact: true }).waitFor();
    assert.equal(await page.locator("[data-creator-tour-highlight]").count(), 0);
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    await page.getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title, exact: true }).waitFor();
    await page.getByRole("button", { name: "Skip tour", exact: true }).click();
    assert.equal(await page.getByRole("textbox", { name: "Preset name", exact: true }).inputValue(), "My saved preset");
    await page.reload();
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    await page.getByRole("button", { name: "Help", exact: true }).waitFor();
    assert.equal(await page.locator("[data-creator-tour-highlight]").count(), 0);
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await page.getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title, exact: true }).waitFor();
    await page.setViewportSize({ width: 500, height: 700 });
    await page.getByRole("heading", { name: "The Creator needs a wider screen", exact: true }).waitFor();
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("button", { name: "Skip tour", exact: true }).click();
  } finally {
    await browser.close();
  }
});
