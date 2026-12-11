import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

test(
  "Creator home header stays visible while scrolling presets",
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
        viewport: { width: 1440, height: 768 },
      });
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create`,
        { waitUntil: "domcontentloaded" }
      );
      await page
        .getByRole("heading", { name: "Make it yours.", exact: true })
        .waitFor();
      const header = page.getByRole("banner");
      const shell = await header.evaluate((element) => {
        const main = element.parentElement!.querySelector("main")!;
        return {
          secondary:
            getComputedStyle(element).backgroundColor ===
            getComputedStyle(element.parentElement!).backgroundColor,
          mainMargin: main.getBoundingClientRect().x,
          framed: !!main.querySelector('[data-slot="border-flash-frame"]'),
          rounded: getComputedStyle(main).borderTopLeftRadius !== "0px",
        };
      });
      assert.equal(shell.secondary, true);
      assert.equal(shell.mainMargin, 8);
      assert.equal(shell.framed, true);
      assert.equal(shell.rounded, true);
      const before = await header.boundingBox();
      assert.ok(before);
      await page.mouse.move(1100, 650);
      await page.mouse.wheel(0, 800);
      await page.waitForFunction(() => window.scrollY > 200);
      const after = await header.boundingBox();
      assert.ok(after);
      assert.ok(Math.abs(after.y - before.y) < 1);
      assert.equal(
        await header.evaluate((element) => getComputedStyle(element).position),
        "sticky"
      );
      assert.ok(
        await header
          .getByRole("link", { name: "rlz-ui", exact: true })
          .isVisible()
      );
    } finally {
      await browser.close();
    }
  }
);
