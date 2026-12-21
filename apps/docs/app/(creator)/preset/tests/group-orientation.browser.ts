import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";

const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

function launchOptions() {
  return {
    headless: true,
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  };
}

test(
  "Documentation vertical Group keeps square icon buttons",
  { timeout: 120_000 },
  async () => {
    const browser = await chromium.launch(launchOptions());
    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 1000 },
      });
      await page.goto(`${baseUrl}/docs/components/group`, {
        waitUntil: "domcontentloaded",
      });
      const group = page.locator(
        '[data-slot="group"][data-orientation="vertical"]'
      );
      await group.waitFor({ timeout: 60_000 });
      const buttons = await group.locator('[data-slot="button"]').evaluateAll(
        (elements) =>
          elements.map((element) => {
            const rect = element.getBoundingClientRect();
            return {
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            };
          })
      );
      assert.equal(buttons.length, 2);
      for (const button of buttons) {
        assert.equal(
          button.width,
          button.height,
          "Vertical icon buttons stay square instead of collapsing"
        );
      }
    } finally {
      await browser.close();
    }
  }
);

test(
  "Creator vertical Group aligns attached siblings and omits the attached axis",
  { timeout: 120_000 },
  async () => {
    const browser = await chromium.launch(launchOptions());
    try {
      const page = await browser.newPage({
        viewport: { width: 1700, height: 1100 },
      });
      await skipCreatorTour(page);
      await page.goto(`${baseUrl}/preset/create?preset=default`, {
        waitUntil: "domcontentloaded",
        timeout: 60_000,
      });
      await selectCreatorComponent(page, "Group");
      const frame = page.frameLocator('iframe[title="Preset playground"]');
      await frame
        .locator('[data-source-preview="group"]')
        .waitFor({ timeout: 90_000 });
      const vertical = frame.locator(
        '[data-preview-scenario="variant-orientation-vertical"]'
      );
      await vertical.waitFor({ timeout: 90_000 });
      const groupIds = await frame
        .locator("[data-preview-group]")
        .evaluateAll((groups) =>
          groups.map((group) => group.getAttribute("data-preview-group"))
        );
      assert.ok(!groupIds.includes("axis:attached"));
      assert.ok(groupIds.includes("axis:orientation"));
      const layout = await vertical.evaluate((root) => {
        const buttons = [...root.querySelectorAll('[data-slot="button"]')];
        return buttons.map((button) => {
          const rect = button.getBoundingClientRect();
          const style = getComputedStyle(button);
          return {
            x: rect.x,
            width: rect.width,
            radiusStart: parseFloat(style.borderStartStartRadius),
            radiusEnd: parseFloat(style.borderEndStartRadius),
          };
        });
      });
      assert.equal(layout.length, 3);
      const [, archive, report] = layout;
      assert.equal(archive!.x, report!.x, "Attached vertical buttons align");
      assert.equal(
        archive!.width,
        report!.width,
        "Attached vertical buttons share one width"
      );
      assert.ok(archive!.radiusStart > 0);
      assert.equal(archive!.radiusEnd, 0);
      assert.equal(report!.radiusStart, 0);
      assert.ok(report!.radiusEnd > 0);
    } finally {
      await browser.close();
    }
  }
);
