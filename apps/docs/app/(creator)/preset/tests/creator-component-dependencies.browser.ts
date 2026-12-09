import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";

test(
  "Creator shows dependencies, navigates to consumers and warns in the class editor",
  { timeout: 120_000 },
  async () => {
    const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
        (process.platform === "win32" && existsSync(edge) ? edge : undefined),
    });
    const page = await browser.newPage({
      viewport: { width: 1700, height: 1100 },
    });
    try {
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
      await selectCreatorComponent(page, "Autocomplete");
      await page.getByRole("button", { name: "Dependencies", exact: true }).click();
      const dependencies = page.getByRole("region", {
        name: "Component dependencies",
        exact: true,
      });
      await dependencies.waitFor();
      assert.ok(
        (await dependencies.innerText()).includes(
          "Input: component · Input (variant)"
        )
      );
      await dependencies
        .getByRole("button", { name: "Open Input dependencies", exact: true })
        .click();
      await dependencies
        .getByRole("button", {
          name: "Open Autocomplete dependencies",
          exact: true,
        })
        .waitFor();
      assert.ok((await dependencies.innerText()).includes("Used by"));
      await page.getByRole("button", { name: "Classes", exact: true }).click();
      await page.locator('#editor-component button[title="input"]').click();
      await page
        .getByRole("button", { name: "Edit classes of Input", exact: true })
        .click();
      const impact = page.getByRole("region", {
        name: "Component dependency impact",
        exact: true,
      });
      await impact.waitFor();
      assert.ok((await impact.innerText()).includes("Autocomplete"));
      assert.ok((await impact.innerText()).includes("not style groups"));
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      await selectCreatorComponent(page, "Select");
      assert.ok(
        (await dependencies.innerText()).includes(
          "Trigger: variant styles · buttonVariants (size)"
        )
      );
      await page.getByRole("button", { name: "Classes", exact: true }).click();
      const trigger = page.locator(
        '#editor-component button[title="select-trigger"]'
      );
      assert.ok(
        (
          await trigger
            .getByLabel("Uses shared component styles")
            .getAttribute("title")
        )?.includes("size")
      );
    } finally {
      await browser.close();
    }
  }
);
