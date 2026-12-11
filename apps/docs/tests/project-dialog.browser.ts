import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

test(
  "new project framework choices stay inside the dialog at desktop and mobile widths",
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
        viewport: { width: 1280, height: 900 },
      });
      await page.goto(process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000", {
        waitUntil: "domcontentloaded",
      });
      await page
        .getByRole("button", { name: "Open new project", exact: true })
        .first()
        .click();
      const dialog = page.getByRole("dialog");
      const group = dialog.getByRole("group", {
        name: "Select framework",
        exact: true,
      });
      for (const width of [1280, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await group.waitFor();
        for (const name of ["Next.js", "Vite", "React"]) {
          const toggle = group
            .locator('[data-slot="toggle"]')
            .filter({ hasText: name });
          const { box, bounds } = await toggle.evaluate((element) => ({
            box: element.getBoundingClientRect().toJSON(),
            bounds: element.parentElement!.getBoundingClientRect().toJSON(),
          }));
          assert.ok(
            box.x >= bounds.x - 1 &&
              box.x + box.width <= bounds.x + bounds.width + 1,
            `${name} fits at ${width}px`
          );
          await toggle.click();
          assert.equal(await toggle.getAttribute("aria-pressed"), "true");
        }
      }
      await dialog
        .getByRole("tab", { name: "Existing Project", exact: true })
        .click();
      assert.equal(await group.count(), 0);
    } finally {
      await browser.close();
    }
  }
);
