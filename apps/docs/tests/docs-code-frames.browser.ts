import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

test(
  "docs code frames retain inset borders when expanded or clipped in both themes",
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
      for (const theme of ["dark", "light"]) {
        const page = await browser.newPage({
          viewport: { width: 1440, height: 1000 },
        });
        await page.addInitScript(
          (theme) => localStorage.setItem("theme", theme),
          theme
        );
        await page.goto(
          `${
            process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
          }/docs/components/accordion`,
          { waitUntil: "domcontentloaded" }
        );
        await page
          .getByRole("button", { name: "Show Code", exact: true })
          .first()
          .click();
        const joined = page
          .locator("[data-docs-code-block]")
          .filter({ has: page.locator("pre") });
        await joined.first().waitFor();
        const joinedFrame = await joined.first().evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            top: style.borderTopWidth,
            left: style.borderLeftWidth,
            right: style.borderRightWidth,
            bottom: style.borderBottomWidth,
            ring: style.getPropertyValue("--tw-ring-shadow"),
          };
        });
        assert.equal(joinedFrame.top, "0px");
        for (const edge of ["left", "right", "bottom"] as const)
          assert.equal(joinedFrame[edge], "1px");
        assert.doesNotMatch(joinedFrame.ring, /0px 0px 0px 1px/);
        await page.getByRole("tab", { name: "Manual", exact: true }).click();
        const source = page
          .locator("[data-docs-code-block]")
          .filter({ hasText: "components/ui/accordion.tsx" });
        await source.waitFor();
        const wrapper = source.locator("..").locator("..");
        const frame = await wrapper.evaluate((element) => {
          const style = getComputedStyle(element);
          return [
            style.borderTopWidth,
            style.borderRightWidth,
            style.borderBottomWidth,
            style.borderLeftWidth,
          ];
        });
        assert.deepEqual(frame, ["1px", "1px", "1px", "1px"]);
        const corners = await wrapper.evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            radius: style.borderBottomLeftRadius,
            overflow: style.overflow,
          };
        });
        assert.notEqual(corners.radius, "0px");
        assert.equal(corners.overflow, "hidden");
        const fade = await wrapper
          .getByRole("button", { name: "Expand", exact: true })
          .last()
          .evaluate((element) =>
            getComputedStyle(element)
              .getPropertyValue("--tw-gradient-from")
              .trim()
          );
        assert.equal(
          fade,
          "rgba(0, 0, 0, 0)",
          "The code fade must start transparent, without an opaque horizontal cutoff"
        );
        const alignment = await wrapper
          .locator('[data-slot="separator"]')
          .evaluate((separator) => {
            const bounds = separator.getBoundingClientRect();
            const button = separator
              .parentElement!.querySelector("button")!
              .getBoundingClientRect();
            return Math.abs(
              bounds.y + bounds.height / 2 - button.y - button.height / 2
            );
          });
        assert.ok(
          alignment < 1,
          "The separator must be centered beside Expand"
        );
        await wrapper
          .getByRole("button", { name: "Expand", exact: true })
          .first()
          .click();
        await wrapper
          .getByRole("button", { name: "Collapse", exact: true })
          .first()
          .waitFor();
        assert.ok(await source.locator("pre").first().isVisible());
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
);
