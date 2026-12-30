import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium, type Page } from "playwright";
import { createStore } from "jotai";
import type { RegistryPreset } from "@rlzee/registry";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { contrastRatio } from "@creator/features/colors/lib/palette";
import { skipCreatorTour } from "./helpers/creator-tour";

async function savedPreset(page: Page) {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!).preset as RegistryPreset,
    CREATOR_DRAFT_KEY
  );
}

test(
  "palette harmony, per-theme locks, contextual warnings and preview sync work together",
  { timeout: 180_000 },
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
      const content = structuredClone(
        createStore().get(creatorDraftContentAtom)
      );
      content.preset.name = "Intelligent palette";
      await page.addInitScript(
        ({ key, content }) => {
          if (window.top !== window) return;
          if (!sessionStorage.getItem("palette-test-seeded")) {
            localStorage.setItem(
              key,
              JSON.stringify({
                ...content,
                version: 1,
                createdAt: 1000,
                updatedAt: 2000,
              })
            );
            localStorage.setItem("rlz-creator-mode", JSON.stringify("simple"));
            localStorage.setItem("theme", "dark");
            sessionStorage.setItem("palette-test-seeded", "true");
          }
        },
        { key: CREATOR_DRAFT_KEY, content }
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create`,
        { waitUntil: "domcontentloaded" }
      );
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      const editor = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await editor.getByRole("tab", { name: "Colors", exact: true }).click();
      const appearance = editor.getByRole("group", {
        name: "Palette appearance",
        exact: true,
      });
      assert.equal(
        await appearance
          .getByRole("button", { name: "Dark", exact: true })
          .getAttribute("aria-pressed"),
        "true"
      );
      const beforeTheme = await savedPreset(page);
      await page.waitForFunction(
        () =>
          document
            .querySelector("iframe")!
            .contentDocument?.documentElement.classList.contains("dark") ===
          true
      );
      await appearance
        .getByRole("button", { name: "Light", exact: true })
        .click();
      await page.waitForFunction(
        () =>
          document
            .querySelector("iframe")!
            .contentDocument?.documentElement.classList.contains("dark") ===
          false
      );
      assert.deepEqual(
        await savedPreset(page),
        beforeTheme,
        "Changing the preview appearance must not edit the preset"
      );
      await editor
        .getByRole("switch", { name: "Sync palette with preview", exact: true })
        .uncheck();
      await appearance
        .getByRole("button", { name: "Dark", exact: true })
        .click();
      assert.equal(
        await page.evaluate(() =>
          document
            .querySelector("iframe")!
            .contentDocument!.documentElement.classList.contains("dark")
        ),
        false
      );
      await editor
        .getByText("Editing dark · Preview is light.", { exact: true })
        .waitFor();
      await editor
        .getByRole("switch", { name: "Sync palette with preview", exact: true })
        .check();
      await page.waitForFunction(
        () =>
          document
            .querySelector("iframe")!
            .contentDocument?.documentElement.classList.contains("dark") ===
          true
      );
      await page
        .getByRole("button", { name: "Toggle theme", exact: true })
        .click();
      await page.waitForFunction(
        () =>
          document
            .querySelector("iframe")!
            .contentDocument?.documentElement.classList.contains("dark") ===
          false
      );
      assert.equal(
        await appearance
          .getByRole("button", { name: "Light", exact: true })
          .getAttribute("aria-pressed"),
        "true"
      );
      await editor.getByRole("tab", { name: "Tokens", exact: true }).click();
      await editor
        .getByRole("textbox", { name: "dark value of --primary", exact: true })
        .focus();
      await page.waitForFunction(
        () =>
          document
            .querySelector("iframe")!
            .contentDocument?.documentElement.classList.contains("dark") ===
          true
      );
      await editor
        .getByRole("textbox", { name: "light value of --primary", exact: true })
        .focus();
      await page.waitForFunction(
        () =>
          document
            .querySelector("iframe")!
            .contentDocument?.documentElement.classList.contains("dark") ===
          false
      );
      assert.deepEqual(
        await savedPreset(page),
        beforeTheme,
        "Focusing an appearance in Tokens must only synchronize the preview"
      );
      await editor.getByRole("tab", { name: "Palette", exact: true }).click();

      await editor
        .getByRole("button", { name: "Edit palette background", exact: true })
        .click();
      await page
        .getByRole("textbox", { name: "Palette background value", exact: true })
        .fill("#111218");
      await page.keyboard.press("Escape");
      await editor
        .getByRole("button", { name: "Lock background (light)", exact: true })
        .click();
      await editor
        .getByRole("button", { name: "Edit palette accent", exact: true })
        .click();
      await page
        .getByRole("textbox", { name: "Palette accent value", exact: true })
        .fill("#193cb8");
      await page.keyboard.press("Escape");
      await editor
        .getByRole("button", { name: "Lock accent (light)", exact: true })
        .click();
      await editor
        .getByRole("button", { name: "Semantic colors", exact: true })
        .click();
      for (const name of ["Success", "Warning", "Error", "Info"])
        await editor
          .getByRole("button", {
            name: `Edit palette ${name.toLowerCase()}`,
            exact: true,
          })
          .waitFor();
      await editor
        .getByRole("button", { name: "Edit palette success", exact: true })
        .click();
      await page
        .getByRole("textbox", { name: "Palette success value", exact: true })
        .fill("#198754");
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key)!)
            .preset.colors.flatMap(
              (section: { tokens: unknown[] }) => section.tokens
            )
            .some(
              (token: { cssVar: string; light: { value: string } }) =>
                token.cssVar === "--success" && token.light.value === "#198754"
            ),
        CREATOR_DRAFT_KEY
      );
      const beforeGeneration = await savedPreset(page);
      await editor
        .getByRole("textbox", { name: "Palette seed color", exact: true })
        .fill("#eab308");
      await editor
        .getByRole("group", { name: "Color harmony", exact: true })
        .getByRole("button", { name: "Complementary", exact: true })
        .click();
      assert.deepEqual(
        await savedPreset(page),
        beforeGeneration,
        "Choosing a seed, harmony or lock is not a design edit until generation"
      );
      await editor.getByText(/2 locked in Light/).waitFor();
      await editor
        .getByRole("button", { name: "Generate palette", exact: true })
        .click();
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key)!)
            .preset.colors.flatMap(
              (section: { tokens: unknown[] }) => section.tokens
            )
            .some(
              (token: { cssVar: string; dark: { value: string } }) =>
                token.cssVar === "--primary" && token.dark.value === "#eab308"
            ),
        CREATOR_DRAFT_KEY
      );
      const generated = await savedPreset(page);
      const values = Object.fromEntries(
        generated.colors.flatMap((section) =>
          section.tokens.map((token) => [token.cssVar, token.light.value])
        )
      );
      assert.equal(values["--background"], "#111218");
      assert.equal(values["--primary"], "#193cb8");
      assert.equal(values["--success"], "#198754");
      assert.ok(
        contrastRatio(values["--primary-foreground"], values["--primary"])! >=
          4.5,
        "Unlocked text should adapt to a locked accent"
      );
      assert.ok(
        contrastRatio(values["--foreground"], values["--background"])! >= 4.5,
        "Unlocked text should adapt to a locked background"
      );
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(
        ({ key, colors }) =>
          JSON.stringify(
            JSON.parse(localStorage.getItem(key)!).preset.colors
          ) === JSON.stringify(colors),
        { key: CREATOR_DRAFT_KEY, colors: beforeGeneration.colors }
      );
      await editor
        .getByRole("button", { name: "Unlock background (light)", exact: true })
        .waitFor();
      await page.getByRole("button", { name: "Redo", exact: true }).click();

      await editor
        .getByRole("button", {
          name: "Edit palette text on accent",
          exact: true,
        })
        .click();
      await page
        .getByRole("textbox", {
          name: "Palette text on accent value",
          exact: true,
        })
        .fill("#193cb8");
      await page.keyboard.press("Escape");
      await editor
        .getByRole("button", {
          name: "Lock text on accent (light)",
          exact: true,
        })
        .click();
      await editor
        .getByRole("group", { name: "Color harmony", exact: true })
        .getByRole("button", { name: "Neutral", exact: true })
        .click();
      await editor
        .getByRole("button", { name: "Generate palette", exact: true })
        .click();
      const warning = editor.getByRole("button", {
        name: "Low contrast for text on accent",
        exact: true,
      });
      await warning.waitFor();
      await warning.hover();
      const tooltip = page.locator('[data-slot="tooltip-popup"]');
      await tooltip.waitFor();
      assert.match(await tooltip.innerText(), /1\.0:1/);
      await page.mouse.move(0, 0);
      await tooltip.waitFor({ state: "hidden" });
      assert.equal(
        await editor
          .getByRole("region", { name: "Palette contrast", exact: true })
          .count(),
        0,
        "Contrast warnings must stay contextual, not a second preview section"
      );
      await editor
        .getByRole("button", {
          name: "Unlock text on accent (light)",
          exact: true,
        })
        .click();
      await editor
        .getByRole("button", { name: "Unlock background (light)", exact: true })
        .click();
      await editor
        .getByRole("button", { name: "Generate palette", exact: true })
        .click();
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key)!)
            .preset.colors.flatMap(
              (section: { tokens: unknown[] }) => section.tokens
            )
            .some(
              (token: { cssVar: string; light: { value: string } }) =>
                token.cssVar === "--primary-foreground" &&
                token.light.value === "#ffffff"
            ),
        CREATOR_DRAFT_KEY
      );
      assert.equal(
        await editor
          .getByRole("button", { name: /^Low contrast for / })
          .count(),
        0
      );
      await page.reload({ waitUntil: "domcontentloaded" });
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await editor.getByRole("tab", { name: "Colors", exact: true }).click();
      await editor
        .getByRole("button", { name: "Unlock accent (light)", exact: true })
        .waitFor();
      await editor
        .getByRole("button", { name: "Lock background (light)", exact: true })
        .waitFor();
      assert.equal((await savedPreset(page)).name, "Intelligent palette");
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
