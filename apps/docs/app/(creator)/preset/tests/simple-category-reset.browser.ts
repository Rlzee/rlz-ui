import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { createStore } from "jotai";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { DRAFT_NAME } from "@creator/core/state/preset-builder";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Simple starts with Colors and confirms category-specific resets with Undo/Redo",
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
      const content = structuredClone(
        createStore().get(creatorDraftContentAtom)
      );
      content.preset.name = "Category reset UI";
      content.preset.base.layout.radius = 2;
      content.preset.colors
        .flatMap((section) => section.tokens)
        .find((token) => token.cssVar === "--primary")!.light.value = "#ef4444";
      content.edits = {
        input: { partClasses: { Root: "px-8 border-primary" } },
      };
      await page.addInitScript(
        ({ content, key }) => {
          if (window.top !== window) return;
          localStorage.setItem("rlz-creator-mode", JSON.stringify("simple"));
          localStorage.setItem(
            key,
            JSON.stringify({
              ...content,
              version: 1,
              createdAt: 1000,
              updatedAt: 2000,
            })
          );
        },
        { content, key: CREATOR_DRAFT_KEY }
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
      const tabs = editor
        .getByRole("tab")
        .filter({ hasNotText: /Palette|Tokens/ });
      assert.deepEqual(await tabs.allTextContents(), [
        "Colors",
        "Design",
        "Components",
        "Info",
      ]);
      assert.equal(
        await editor
          .getByRole("tab", { name: "Colors", exact: true })
          .getAttribute("aria-selected"),
        "true"
      );
      const saved = () =>
        page.evaluate((key) => {
          const { preset, edits } = JSON.parse(localStorage.getItem(key)!);
          return { preset, edits };
        }, CREATOR_DRAFT_KEY);
      const before = await saved();
      await editor
        .getByRole("button", { name: "Reset Colors category", exact: true })
        .click();
      const dialog = page.getByRole("alertdialog");
      await dialog
        .getByRole("heading", { name: "Reset Colors?", exact: true })
        .waitFor();
      assert.deepEqual(
        await saved(),
        before,
        "Opening confirmation must not reset anything"
      );
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      assert.deepEqual(await saved(), before);
      const confirm = async (label: string) => {
        await editor
          .getByRole("button", { name: `Reset ${label} category`, exact: true })
          .click();
        await dialog
          .getByRole("button", { name: `Reset ${label}`, exact: true })
          .click();
        await dialog.waitFor({ state: "hidden" });
      };
      const nativePrimary = defaultPreset.colors
        .flatMap((section) => section.tokens)
        .find((token) => token.cssVar === "--primary")!.light.value;
      await confirm("Colors");
      await page.waitForFunction(
        ({ key, value }) =>
          JSON.parse(localStorage.getItem(key)!)
            .preset.colors.flatMap(
              (section: {
                tokens: { cssVar: string; light: { value: string } }[];
              }) => section.tokens
            )
            .find((token: { cssVar: string }) => token.cssVar === "--primary")
            .light.value === value,
        { key: CREATOR_DRAFT_KEY, value: nativePrimary }
      );
      assert.equal((await saved()).preset.base.layout.radius, 2);
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(
        (key) =>
          JSON.parse(localStorage.getItem(key)!)
            .preset.colors.flatMap(
              (section: {
                tokens: { cssVar: string; light: { value: string } }[];
              }) => section.tokens
            )
            .find((token: { cssVar: string }) => token.cssVar === "--primary")
            .light.value === "#ef4444",
        CREATOR_DRAFT_KEY
      );
      await page.getByRole("button", { name: "Redo", exact: true }).click();
      await editor.getByRole("tab", { name: "Design", exact: true }).click();
      await confirm("Design");
      await page.waitForFunction(
        ({ key, radius }) =>
          JSON.parse(localStorage.getItem(key)!).preset.base.layout.radius ===
          radius,
        { key: CREATOR_DRAFT_KEY, radius: defaultPreset.base.layout.radius }
      );
      assert.match((await saved()).edits.input.partClasses.Root, /px-8/);
      await editor
        .getByRole("tab", { name: "Components", exact: true })
        .click();
      await confirm("Components");
      await page.waitForFunction(
        (key) =>
          Object.keys(JSON.parse(localStorage.getItem(key)!).edits).length ===
          0,
        CREATOR_DRAFT_KEY
      );
      await editor.getByRole("tab", { name: "Info", exact: true }).click();
      await confirm("Info");
      await page.waitForFunction(
        ({ key, name }) =>
          JSON.parse(localStorage.getItem(key)!).preset.name === name,
        { key: CREATOR_DRAFT_KEY, name: DRAFT_NAME }
      );
      assert.equal((await saved()).preset.id, before.preset.id);
    } finally {
      await browser.close();
    }
  }
);
