import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium, type Locator } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";

async function assertAttached(input: Locator) {
  const styles = await input.evaluate((element) =>
    [...element.parentElement!.children].map((child) => {
      const style = getComputedStyle(child);
      return {
        startStart: parseFloat(style.borderStartStartRadius),
        startEnd: parseFloat(style.borderStartEndRadius),
        endStart: parseFloat(style.borderEndStartRadius),
        endEnd: parseFloat(style.borderEndEndRadius),
        borderStart: parseFloat(style.borderInlineStartWidth),
        borderEnd: parseFloat(style.borderInlineEndWidth),
      };
    })
  );
  const [decrement, field, increment] = styles;
  assert.equal(styles.length, 3);
  assert.ok(decrement!.startStart > 0);
  assert.ok(decrement!.endStart > 0);
  assert.equal(decrement!.startEnd, 0, "Decrement stays attached to the input");
  assert.equal(decrement!.endEnd, 0);
  assert.equal(decrement!.borderEnd, 0);
  assert.deepEqual(
    field,
    {
      startStart: 0,
      startEnd: 0,
      endStart: 0,
      endEnd: 0,
      borderStart: 0,
      borderEnd: 0,
    },
    "Creator utility CSS must not override attached Group styles"
  );
  assert.equal(increment!.startStart, 0);
  assert.equal(increment!.endStart, 0);
  assert.equal(increment!.borderStart, 0);
  assert.ok(increment!.startEnd > 0);
  assert.ok(increment!.endEnd > 0);
}

test(
  "Creator safelisted utilities preserve attached number fields in the animation studio",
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
        viewport: { width: 1700, height: 1100 },
      });
      await skipCreatorTour(page);
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create?preset=default`,
        {
          waitUntil: "domcontentloaded",
          timeout: 60_000,
        }
      );
      await selectCreatorComponent(page, "Dialog");
      await page.getByRole("button", { name: "Animations", exact: true }).click();
      await page
        .getByRole("button", { name: "Create", exact: true })
        .first()
        .click();
      const duration = page.getByRole("textbox", {
        name: "Duration (ms)",
        exact: true,
      });
      const delay = page.getByRole("textbox", {
        name: "Delay (ms)",
        exact: true,
      });
      await duration.waitFor();
      for (const dark of [false, true]) {
        await page.evaluate(
          (dark) => document.documentElement.classList.toggle("dark", dark),
          dark
        );
        await assertAttached(duration);
        await assertAttached(delay);
        await duration.fill("450");
        await duration.press("Tab");
        await delay
          .locator("..")
          .getByRole("button", { name: "Increase", exact: true })
          .click();
        await assertAttached(duration);
        await assertAttached(delay);
        await page.getByRole("tab", { name: "Preview", exact: true }).click();
      await page
        .getByRole("button", { name: "Create", exact: true })
        .first()
        .click();
      await duration.waitFor();
        await assertAttached(duration);
        await assertAttached(delay);
      }
    } finally {
      await browser.close();
    }
  }
);
