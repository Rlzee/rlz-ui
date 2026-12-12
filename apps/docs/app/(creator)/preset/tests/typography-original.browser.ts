import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Simple typography selects available native choices, offers resets and explains line height",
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
      const editor = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await editor.getByRole("tab", { name: "Design", exact: true }).click();
      for (const [label, description] of [
        ["Headings font", "Titles and headings that use the heading font."],
        ["Body font", "The default typeface for your interface."],
        ["Code font", "Code and monospaced text."],
      ]) {
        const resetButton = editor.getByRole("button", {
          name: `Clear ${label.toLowerCase()}`,
          exact: true,
        });
        await resetButton.waitFor();
        const layout = await resetButton.evaluate((element, description) => {
          const help = element.parentElement!.querySelector(
            `button[aria-label="${description}"]`
          )!;
          const button = element.getBoundingClientRect();
          const helpBox = help.getBoundingClientRect();
          const icon = element.querySelector("svg")!.getBoundingClientRect();
          const helpIcon = help.querySelector("svg")!.getBoundingClientRect();
          return {
            button: [button.width, button.height],
            help: [helpBox.width, helpBox.height],
            icons: [icon.width, icon.height, helpIcon.width, helpIcon.height],
            gap: button.x - helpBox.right,
            centered: Math.abs(button.y - helpBox.y) < 1,
          };
        }, description);
        assert.deepEqual(layout.button, [24, 24]);
        assert.deepEqual(layout.help, [24, 24]);
        assert.deepEqual(layout.icons, [14, 14, 14, 14]);
        assert.ok(layout.centered);
        assert.ok(
          layout.gap >= 0 && layout.gap <= 6,
          "Help and reset must be grouped together on the right"
        );
      }
      assert.equal(
        await editor
          .getByRole("group", { name: "Global motion", exact: true })
          .count(),
        0
      );
      for (const [label, choice, nativeChoice] of [
        ["Font scale", "Large", "Original"],
        ["Heading weight", "Bold", "Semibold"],
        ["Body weight", "Semibold", "Original"],
        ["Line height", "Relaxed", "Original"],
        ["Heading capitalization", "UPPERCASE", "As written"],
      ]) {
        const group = editor.getByRole("group", { name: label, exact: true });
        if (nativeChoice !== "Original") {
          assert.equal(
            await group
              .getByRole("button", { name: "Original", exact: true })
              .count(),
            0,
            `${label} must not duplicate its native choice`
          );
        }
        const original = group.getByRole("button", {
          name: nativeChoice,
          exact: true,
        });
        await original.waitFor();
        assert.equal(
          await original.getAttribute("aria-pressed"),
          "true",
          `${label} starts with native styles`
        );
        await group.getByRole("button", { name: choice, exact: true }).click();
        assert.equal(await original.getAttribute("aria-pressed"), "false");
        await editor
          .getByRole("button", {
            name: `Restore original ${label.toLowerCase()}`,
            exact: true,
          })
          .click();
        assert.equal(
          await original.getAttribute("aria-pressed"),
          "true",
          `${label} is restored`
        );
      }
      const help = editor.getByRole("button", {
        name: /^Line height is the vertical space/,
      });
      await help.hover();
      const tooltip = page.locator('[data-slot="tooltip-popup"]');
      await tooltip.waitFor();
      assert.match(await tooltip.innerText(), /not the font size/);
      await page.mouse.move(0, 0);
      await page
        .getByRole("button", {
          name: "Increase global letter spacing",
          exact: true,
        })
        .click();
      const originalSpacing = editor.getByRole("button", {
        name: "Restore original letter spacing",
        exact: true,
      });
      assert.equal(await originalSpacing.isEnabled(), true);
      await originalSpacing.click();
      assert.equal(await originalSpacing.isDisabled(), true);
      await page.setViewportSize({ width: 1024, height: 768 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth
        )
      );
    } finally {
      await browser.close();
    }
  }
);
