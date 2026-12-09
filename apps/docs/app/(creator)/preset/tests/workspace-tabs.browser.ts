import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium, type Page } from "playwright";

async function closeWithoutScrollbar(page: Page, button: string) {
  const list = page.getByRole("tab", { name: "Preview", exact: true }).locator("..");
  await list.locator('[data-slot="tabs-indicator"]').evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished.catch(() => {})))
  );
  const before = await list.boundingBox();
  // Keep this frame-sampling callback as browser JavaScript: tsx's injected
  // function-name helpers are not available inside Playwright's browser realm.
  const frames = await page.evaluate<{ scrollbarWidth: string; height: number; animations: number }[]>(`
    new Promise((resolve) => {
      const button = [...document.querySelectorAll('button')].find((item) => item.getAttribute('aria-label') === ${JSON.stringify(button)});
      const element = button.closest('[data-slot="tabs"]').querySelector('[data-slot="tabs-list"]');
      const samples = [];
      button.click();
      requestAnimationFrame(function sample() {
        samples.push({
          scrollbarWidth: getComputedStyle(element).scrollbarWidth,
          height: element.getBoundingClientRect().height,
          animations: element.querySelector('[data-slot="tabs-indicator"]').getAnimations().length,
        });
        if (samples.length < 30) requestAnimationFrame(sample);
        else resolve(samples);
      });
    })
  `);
  assert.ok(frames.every((frame) => frame.scrollbarWidth === "none"), "The native scrollbar remains hidden throughout the animation");
  assert.ok(frames.some((frame) => frame.animations > 0), "The indicator keeps its closing animation");
  assert.ok(frames.every((frame) => Math.abs(frame.height - before!.height) <= 1), "Closing a tab must not flash a scrollbar or change the bar height");
}

test("closing workspace tabs preserves animation without showing a native scrollbar", {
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
    await page.getByRole("tab", { name: "Preview", exact: true }).waitFor();
    for (const tab of ["Diff", "History"]) {
      await page.getByRole("button", { name: "Add", exact: true }).click();
      await page.getByRole("menuitem", { name: tab, exact: true }).click();
    }
    await closeWithoutScrollbar(page, "Close History");
    await page.getByRole("tab", { name: "Diff", exact: true }).click();
    await closeWithoutScrollbar(page, "Close Diff");
    assert.equal(await page.getByRole("tab", { name: "Preview", exact: true }).getAttribute("aria-selected"), "true");
  } finally {
    await browser.close();
  }
});
