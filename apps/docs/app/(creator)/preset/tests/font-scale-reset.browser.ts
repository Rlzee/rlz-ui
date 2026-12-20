import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Resetting font scale restores title line height and title-description spacing exactly",
  { timeout: 120_000 },
  async () => {
    const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
        (process.platform === "win32" && existsSync(edge) ? edge : undefined),
    });
    try {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 1000 },
      });
      await skipCreatorTour(page);
      await page.addInitScript(() =>
        localStorage.setItem("rlz-creator-mode", JSON.stringify("simple"))
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create?preset=default`,
        { waitUntil: "domcontentloaded" }
      );
      const frame = page.frameLocator('iframe[title="Preset playground"]');
      await frame
        .getByRole("combobox", { name: "Preview example", exact: true })
        .click();
      await frame
        .getByRole("option", { name: "Notifications", exact: true })
        .click();
      const example = frame.getByRole("region", {
        name: "Notifications example",
        exact: true,
      });
      const header = example.locator('[data-slot="card-header"]');
      await header.waitFor();
      const measure = () =>
        header.evaluate((element) => {
          const title = element.querySelector('[data-slot="card-title"]')!;
          const description = element.querySelector(
            '[data-slot="card-description"]'
          )!;
          return {
            fontSize: getComputedStyle(title).fontSize,
            lineHeight: getComputedStyle(title).lineHeight,
            titleHeight: title.getBoundingClientRect().height,
            gap:
              description.getBoundingClientRect().top -
              title.getBoundingClientRect().bottom,
            descriptionLineHeight: getComputedStyle(description).lineHeight,
          };
        });
      const before = await measure();
      const editor = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await editor.getByRole("tab", { name: "Design", exact: true }).click();
      const scale = editor.getByRole("group", {
        name: "Font scale",
        exact: true,
      });
      for (const choice of ["Small", "Regular", "Large"]) {
        await scale.getByRole("button", { name: choice, exact: true }).click();
        await editor
          .getByRole("button", {
            name: "Restore original font scale",
            exact: true,
          })
          .click();
        await page.waitForFunction((size) => {
          const doc = document.querySelector("iframe")!.contentDocument!;
          return (
            getComputedStyle(doc.querySelector('[data-slot="card-title"]')!)
              .fontSize === size
          );
        }, before.fontSize);
        assert.deepEqual(
          await measure(),
          before,
          `${choice} → reset must preserve the native heading metrics`
        );
      }
    } finally {
      await browser.close();
    }
  }
);
