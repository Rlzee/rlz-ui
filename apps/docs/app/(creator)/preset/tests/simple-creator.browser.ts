import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { createStore } from "jotai";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "simple mode edits several components, survives mode changes, and supports undo",
  {
    timeout: 180_000,
  },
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
      content.preset.name = "Simple mode test";
      await page.addInitScript(
        ({ key, content }) => {
          if (window.top !== window) return;
          if (!sessionStorage.getItem("simple-test-seeded")) {
            localStorage.setItem(
              key,
              JSON.stringify({
                ...content,
                version: 1,
                createdAt: 1000,
                updatedAt: 2000,
              })
            );
            localStorage.setItem(
              "rlz-creator-mode",
              JSON.stringify("advanced")
            );
            sessionStorage.setItem("simple-test-seeded", "true");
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
      await page.getByRole("tab", { name: "Simple", exact: true }).click();
      const simple = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await simple.waitFor();
      assert.equal(
        await page
          .getByRole("complementary", { name: "Properties", exact: true })
          .count(),
        0
      );
      const preview = page.frameLocator('iframe[title="Preset playground"]');
      await preview
        .getByRole("heading", { name: "Your interface, together." })
        .waitFor();
      await preview.locator("[data-preset-examples]").waitFor();
      assert.equal(await preview.locator("[data-preview-surface]").count(), 8);
      const designBefore = await page.evaluate((key) => {
        const { preset, edits } = JSON.parse(localStorage.getItem(key)!);
        return JSON.stringify({ preset, edits });
      }, CREATOR_DRAFT_KEY);
      await preview.getByLabel("Preview example", { exact: true }).click();
      await preview
        .getByRole("option", { name: "Team invitation", exact: true })
        .click();
      await preview
        .getByRole("heading", { name: "Better together", exact: true })
        .waitFor();
      assert.equal(await preview.locator("[data-preview-surface]").count(), 1);
      await preview
        .getByRole("textbox", { name: "Invite a teammate", exact: true })
        .fill("preview@example.com");
      await preview.getByLabel("Preview type", { exact: true }).click();
      await preview
        .getByRole("option", { name: "Components", exact: true })
        .click();
      await preview
        .getByLabel("Simple preview component", { exact: true })
        .waitFor();
      await preview.getByLabel("Preview type", { exact: true }).click();
      await preview
        .getByRole("option", { name: "Homepage examples", exact: true })
        .click();
      await preview
        .getByRole("heading", { name: "Better together", exact: true })
        .waitFor();
      assert.equal(
        await page.evaluate((key) => {
          const { preset, edits } = JSON.parse(localStorage.getItem(key)!);
          return JSON.stringify({ preset, edits });
        }, CREATOR_DRAFT_KEY),
        designBefore,
        "Preview selection must not modify the current design"
      );
      await simple
        .getByRole("tab", { name: "Components", exact: true })
        .click();
      await simple
        .getByRole("group", { name: "Shared corners", exact: true })
        .getByRole("button", { name: "Pill", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return ["button", "input", "textarea", "select"].every((slug) =>
          Object.values(draft.edits?.[slug]?.partClasses ?? {}).some(
            (classes) => String(classes).includes("rounded-full")
          )
        );
      }, CREATOR_DRAFT_KEY);
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      await page
        .getByRole("complementary", { name: "Properties", exact: true })
        .waitFor();
      await page.getByRole("tab", { name: "Simple", exact: true }).click();
      await simple
        .getByRole("tab", { name: "Components", exact: true })
        .click();
      assert.equal(
        await simple
          .getByRole("group", { name: "Shared corners", exact: true })
          .getByRole("button", { name: "Pill", exact: true })
          .getAttribute("aria-pressed"),
        "true"
      );
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(() => {
        const group = document.querySelector('[aria-label="Shared corners"]');
        return group?.querySelector('[aria-pressed="true"]') === null;
      });
      assert.equal(
        await simple
          .getByLabel("Exact horizontal padding", { exact: true })
          .count(),
        0
      );
      await simple
        .getByRole("group", { name: "Shared horizontal padding", exact: true })
        .getByRole("button", { name: "Custom", exact: true })
        .click();
      const padding = simple.getByLabel("Exact horizontal padding", {
        exact: true,
      });
      await padding.fill("13");
      await padding.press("Tab");
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return ["button", "input", "textarea", "select"].every((slug) =>
          Object.values(draft.edits?.[slug]?.partClasses ?? {}).some(
            (classes) => String(classes).includes("px-[13px]")
          )
        );
      }, CREATOR_DRAFT_KEY);
      // The same homepage examples receive the live Creator edits, not a starter preset.
      const invitation = preview.getByRole("textbox", {
        name: "Invite a teammate",
        exact: true,
      });
      await invitation.waitFor();
      await invitation.fill("keep-this@example.com");
      await page.waitForFunction(() => {
        const frame = document.querySelector<HTMLIFrameElement>(
          'iframe[title="Preset playground"]'
        );
        return frame?.contentDocument
          ?.querySelector("#demo-invite-email")
          ?.classList.contains("px-[13px]");
      });
      assert.equal(
        await simple
          .getByLabel("Exact horizontal padding", { exact: true })
          .inputValue(),
        "13"
      );
      // Narrowing the selection exposes real component parts without class names.
      await simple
        .getByRole("group", {
          name: "Component selection shortcuts",
          exact: true,
        })
        .getByRole("button", { name: "None", exact: true })
        .click();
      await simple
        .getByRole("checkbox", { name: "Cards", exact: true })
        .check();
      await simple.getByLabel("Component part", { exact: true }).click();
      await page.getByRole("option", { name: "Body", exact: true }).click();
      await simple
        .getByRole("group", { name: "Shared horizontal padding", exact: true })
        .getByRole("button", { name: "Custom", exact: true })
        .click();
      const bodyPadding = simple.getByLabel("Exact horizontal padding", {
        exact: true,
      });
      await bodyPadding.fill("21");
      await bodyPadding.press("Tab");
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return draft.edits?.card?.partClasses?.Body?.includes("px-[21px]");
      }, CREATOR_DRAFT_KEY);
      await simple
        .getByRole("button", {
          name: "Restore horizontal padding",
          exact: true,
        })
        .click();
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return (
          !draft.edits?.card?.partClasses?.Body?.includes("px-[21px]") &&
          draft.edits?.button?.partClasses?.Root?.includes("px-[13px]")
        );
      }, CREATOR_DRAFT_KEY);
      await simple.getByRole("tab", { name: "Colors", exact: true }).click();
      await simple.getByRole("tab", { name: "Tokens", exact: true }).click();
      await simple
        .getByRole("button", {
          name: "Edit custom CSS color: light value of --primary",
          exact: true,
        })
        .click();
      await page
        .getByRole("textbox", { name: "Custom CSS color value", exact: true })
        .fill("#3b82f6");
      await page.getByRole("button", { name: "Apply", exact: true }).click();
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return draft.preset.colors
          .flatMap((section: { tokens: unknown[] }) => section.tokens)
          .some(
            (token: { cssVar: string; light: { value: string } }) =>
              token.cssVar === "--primary" && token.light.value === "#3b82f6"
          );
      }, CREATOR_DRAFT_KEY);
      // The exact advanced editor is reused, including grouped colors and search.
      await simple
        .getByPlaceholder("Search colors...", { exact: true })
        .fill("destructive");
      const feedback = content.preset.colors.find((section) =>
        section.tokens.some((row) => row.cssVar === "--destructive")
      )!;
      await simple
        .getByRole("button", { name: feedback.name, exact: true })
        .click();
      await simple
        .getByRole("textbox", {
          name: "dark value of --destructive",
          exact: true,
        })
        .fill("#aabbcc");
      await simple.getByRole("tab", { name: "Design", exact: true }).click();
      for (const [label, font] of [
        ["Headings font", "Lora"],
        ["Body font", "Roboto"],
        ["Code font", "Roboto Mono"],
      ]) {
        await simple
          .getByRole("combobox", { name: label, exact: true })
          .fill(font!);
        await page
          .getByRole("option")
          .filter({ has: page.getByText(font!, { exact: true }) })
          .click();
        await simple
          .getByRole("combobox", { name: label, exact: true })
          .press("ArrowDown");
        const selectedOption = page.getByRole("option").filter({
          has: page.getByText(font!, { exact: true }),
        });
        const indicator = selectedOption.locator(
          '[data-slot="combobox-item-indicator"]'
        );
        await indicator.waitFor({ state: "visible" });
        const indicatorBox = await indicator.boundingBox();
        const textBox = await selectedOption
          .locator('[data-slot="combobox-item-text"]')
          .boundingBox();
        assert.ok(indicatorBox && textBox);
        assert.ok(
          indicatorBox.x + indicatorBox.width <= textBox.x,
          "Font check belongs in the leading column"
        );
        assert.ok(
          indicatorBox.y >= textBox.y &&
            indicatorBox.y + indicatorBox.height <=
              textBox.y + textBox.height + 1,
          "Font check must stay beside the text, not on a second row"
        );
        await page.keyboard.press("Escape");
      }
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        const typography = draft.preset.recommendations?.typography;
        return (
          typography?.fontHeading === "Lora" &&
          typography.fontSans === "Roboto" &&
          typography.fontMono === "Roboto Mono"
        );
      }, CREATOR_DRAFT_KEY);
      await simple.getByRole("tab", { name: "Info", exact: true }).click();
      await simple
        .getByRole("textbox", { name: "Name", exact: true })
        .fill("Complete visual preset");
      await simple
        .getByRole("textbox", { name: "Description", exact: true })
        .fill("Colors, fonts and info from simple mode.");
      await simple
        .getByRole("button", { name: "Technical details", exact: true })
        .click();
      assert.equal(
        await simple
          .getByRole("textbox", { name: "Id", exact: true })
          .isDisabled(),
        true
      );
      assert.equal(
        await simple
          .getByRole("textbox", { name: "Version", exact: true })
          .isDisabled(),
        true
      );
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return (
          draft.preset.name === "Complete visual preset" &&
          draft.preset.description ===
            "Colors, fonts and info from simple mode." &&
          draft.preset.colors
            .flatMap((section: { tokens: unknown[] }) => section.tokens)
            .some(
              (token: { cssVar: string; dark: { value: string } }) =>
                token.cssVar === "--destructive" &&
                token.dark.value === "#aabbcc"
            )
        );
      }, CREATOR_DRAFT_KEY);
      await page.reload({ waitUntil: "domcontentloaded" });
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await page
        .getByRole("complementary", { name: "Simple editor", exact: true })
        .waitFor();
      assert.equal(
        await page
          .getByRole("tab", { name: "Simple", exact: true })
          .getAttribute("aria-selected"),
        "true"
      );
      assert.equal(
        await page
          .getByRole("textbox", { name: "Preset name", exact: true })
          .inputValue(),
        "Complete visual preset"
      );
      await simple.getByRole("tab", { name: "Design", exact: true }).click();
      assert.equal(
        await simple
          .getByRole("combobox", { name: "Body font", exact: true })
          .inputValue(),
        "Roboto"
      );
      await simple.getByRole("tab", { name: "Info", exact: true }).click();
      assert.equal(
        await simple
          .getByRole("textbox", { name: "Description", exact: true })
          .inputValue(),
        "Colors, fonts and info from simple mode."
      );
    } finally {
      await browser.close();
    }
  }
);
