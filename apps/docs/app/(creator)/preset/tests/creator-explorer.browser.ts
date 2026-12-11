import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { createStore } from "jotai";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { skipCreatorTour } from "./helpers/creator-tour";

const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
async function launch() {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  return chromium.launch({
    headless: true,
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
}

test(
  "the explorer starts small and adding a component does not change the preset",
  { timeout: 120_000 },
  async () => {
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    try {
      await skipCreatorTour(page);
      await page.goto(`${baseUrl}/preset/create`, {
        waitUntil: "domcontentloaded",
      });
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      const explorer = page.locator('[data-creator-tour="explorer"]');
      await explorer
        .getByText("No components yet.", { exact: false })
        .waitFor();
      assert.equal(
        await explorer
          .getByRole("button", { name: "Button", exact: true })
          .count(),
        0
      );
      assert.equal(
        await explorer
          .getByRole("button", { name: "Colors", exact: true })
          .count(),
        1
      );
      const add = explorer.getByRole("button", {
        name: "Add component",
        exact: true,
      });
      await add.click();
      const catalogue = page.getByRole("dialog", {
        name: "Add a component",
        exact: true,
      });
      await catalogue
        .getByRole("combobox", { name: "Search components" })
        .fill("no-such-component");
      await catalogue
        .getByText("No components found. Try another search.", { exact: true })
        .waitFor();
      await page.keyboard.press("Escape");
      await catalogue.waitFor({ state: "hidden" });
      await selectCreatorComponent(page, "Button");
      await page
        .getByRole("heading", { name: "Button", exact: true })
        .waitFor();
      const propertySections = await page.locator(
        '#editor-component > [data-slot="collapsible"] > [data-slot="collapsible-trigger"]'
      ).evaluateAll((triggers) => triggers.map((trigger) => ({
        name: trigger.textContent?.trim(),
        open: trigger.getAttribute("aria-expanded") === "true",
      })));
      assert.deepEqual(propertySections, [
        { name: "Variant", open: true },
        { name: "Size", open: true },
        { name: "Properties", open: true },
        { name: "Appearance", open: true },
        { name: "Animations", open: false },
        { name: "Classes", open: false },
        { name: "Dependencies", open: false },
      ]);
      await explorer.getByRole("button", { name: "Info", exact: true }).click();
      assert.equal(
        await explorer
          .getByRole("button", { name: "Button", exact: true })
          .count(),
        1
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        null
      );
      await add.click();
      assert.equal(
        await catalogue
          .getByRole("option", { name: "Add Button", exact: true })
          .count(),
        0
      );
      await page.keyboard.press("Escape");
      await catalogue.waitFor({ state: "hidden" });
      await page.getByRole("button", { name: "Reset", exact: true }).click();
      await explorer
        .getByText("No components yet.", { exact: false })
        .waitFor();
    } finally {
      await browser.close();
    }
  }
);

test(
  "restoring a draft automatically lists its edited components, not the whole catalogue",
  { timeout: 120_000 },
  async () => {
    const browser = await launch();
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    try {
      await skipCreatorTour(page);
      const content = structuredClone(
        createStore().get(creatorDraftContentAtom)
      );
      content.edits = { button: { partClasses: { Root: "rounded-full" } } };
      const raw = JSON.stringify({
        ...content,
        version: 1,
        createdAt: 1000,
        updatedAt: 2000,
      });
      await page.addInitScript(
        ({ key, raw }) => {
          if (window.top === window && !localStorage.getItem(key))
            localStorage.setItem(key, raw);
        },
        { key: CREATOR_DRAFT_KEY, raw }
      );
      await page.goto(`${baseUrl}/preset/create`, {
        waitUntil: "domcontentloaded",
      });
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      const explorer = page.locator('[data-creator-tour="explorer"]');
      await explorer
        .getByRole("button", { name: "Button", exact: true })
        .waitFor();
      assert.equal(
        await explorer
          .getByRole("button", { name: "Input", exact: true })
          .count(),
        0
      );
      await explorer
        .getByRole("button", { name: "Add component", exact: true })
        .click();
      const palette = page.getByRole("dialog", {
        name: "Add a component",
        exact: true,
      });
      const search = palette.getByRole("combobox", {
        name: "Search components",
      });
      await search.fill("Autocomplete");
      await search.press("ArrowDown");
      await search.press("Enter");
      await palette.waitFor({ state: "hidden" });
      await explorer
        .getByRole("button", { name: "Autocomplete", exact: true })
        .waitFor();
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        raw
      );
      await page.reload();
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await explorer
        .getByRole("button", { name: "Button", exact: true })
        .waitFor();
      assert.equal(
        await explorer
          .getByRole("button", { name: "Autocomplete", exact: true })
          .count(),
        0
      );
    } finally {
      await browser.close();
    }
  }
);
