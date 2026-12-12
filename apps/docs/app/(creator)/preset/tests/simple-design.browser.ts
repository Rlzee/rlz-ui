import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium, type Locator, type Page } from "playwright";
import { createStore } from "jotai";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { skipCreatorTour } from "./helpers/creator-tour";

async function assertWheelScroll(page: Page, viewport: Locator) {
  const size = await viewport.evaluate((element) => ({
    height: element.clientHeight,
    contentHeight: element.scrollHeight,
  }));
  assert.ok(
    size.height > 100,
    "Color viewport should have a constrained, usable height"
  );
  assert.ok(
    size.contentHeight > size.height,
    "Overflowing colors should be scrollable"
  );
  await viewport.evaluate((element) => {
    element.scrollTop = 0;
  });
  await viewport.hover({ position: { x: 8, y: 30 } });
  await page.mouse.wheel(0, 600);
  await page.waitForFunction(
    (element) => element !== null && element.scrollTop > 0,
    await viewport.elementHandle()
  );
}

test(
  "visual design recipes, palette generation and compatible selections work together",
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
      content.preset.name = "Visual design test";
      await page.addInitScript(
        ({ key, content }) => {
          if (window.top !== window) return;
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
      const simple = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await simple
        .getByRole("heading", { name: "Design editor", exact: true })
        .waitFor();
      assert.ok((await simple.locator("header").boundingBox())!.height <= 48);
      await simple.getByRole("tab", { name: "Design", exact: true }).click();
      await simple
        .getByRole("button", {
          name: /Spacing and geometry tune shared design values/,
        })
        .hover();
      const help = page.locator('[data-slot="tooltip-popup"]');
      await help.waitFor();
      const helpBox = (await help.boundingBox())!;
      assert.ok(
        helpBox.width <= 242,
        "Editor help should wrap into a compact popup"
      );
      assert.ok(
        helpBox.height > 36,
        "Long help text should use multiple lines"
      );
      assert.equal(await help.getAttribute("data-variant"), "outline");
      await page.mouse.move(0, 0);
      await help.waitFor({ state: "hidden" });
      await simple
        .getByRole("group", { name: "Geometry", exact: true })
        .getByRole("button", { name: "Soft", exact: true })
        .click();
      await simple
        .getByRole("group", { name: "Global borders", exact: true })
        .getByRole("button", { name: "Bold", exact: true })
        .click();
      assert.equal(
        await simple
          .getByRole("group", { name: "Global elevation", exact: true })
          .count(),
        0
      );
      assert.equal(
        await simple
          .getByRole("group", { name: "Elevation intensity", exact: true })
          .count(),
        0
      );
      await simple
        .getByRole("group", { name: "Heading capitalization", exact: true })
        .getByRole("button", { name: "UPPERCASE", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return (
          draft.preset.base.layout.radius === 0.375 &&
          draft.edits?.card?.partClasses?.Root?.includes("border-2") &&
          draft.edits?.card?.partClasses?.Title?.includes("uppercase")
        );
      }, CREATOR_DRAFT_KEY);
      const preview = page.frameLocator('iframe[title="Preset playground"]');
      await preview
        .getByRole("heading", { name: "Better together", exact: true })
        .waitFor();
      await page.waitForFunction(() => {
        const document =
          window.document.querySelector("iframe")!.contentDocument!;
        const title = document.querySelector('[data-slot="card-title"]');
        const card = document.querySelector('[data-slot="card"]');
        return (
          title &&
          card &&
          getComputedStyle(title).textTransform === "uppercase" &&
          getComputedStyle(card).borderTopWidth === "2px"
        );
      });
      const oldColors = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).preset.colors,
        CREATOR_DRAFT_KEY
      );
      await simple.getByRole("tab", { name: "Colors", exact: true }).click();
      await page.setViewportSize({ width: 1440, height: 720 });
      await assertWheelScroll(
        page,
        simple
          .getByRole("tabpanel", { name: "Palette", exact: true })
          .locator('[data-slot="scroll-area-viewport"]')
      );
      const originalRing = content.preset.colors
        .flatMap((section) => section.tokens)
        .find((token) => token.cssVar === "--ring")!;
      await simple
        .getByRole("button", { name: "Edit palette accent", exact: true })
        .click();
      await page
        .getByRole("textbox", { name: "Palette accent value", exact: true })
        .fill("#2563eb");
      await page.keyboard.press("Escape");
      await page.waitForFunction(
        ({ key, ring }) => {
          const tokens = JSON.parse(
            localStorage.getItem(key)!
          ).preset.colors.flatMap(
            (section: { tokens: unknown[] }) => section.tokens
          );
          const primary = tokens.find(
            (token: { cssVar: string }) => token.cssVar === "--primary"
          );
          const currentRing = tokens.find(
            (token: { cssVar: string }) => token.cssVar === "--ring"
          );
          return (
            primary.light.value === "#2563eb" &&
            currentRing.light.value === ring.light.value &&
            currentRing.dark.value === ring.dark.value
          );
        },
        { key: CREATOR_DRAFT_KEY, ring: originalRing }
      );
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(
        ({ key, colors }) =>
          JSON.stringify(
            JSON.parse(localStorage.getItem(key)!).preset.colors
          ) === JSON.stringify(colors),
        { key: CREATOR_DRAFT_KEY, colors: oldColors }
      );
      await simple
        .getByRole("button", { name: "Generate palette", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return draft.preset.colors
          .flatMap((section: { tokens: unknown[] }) => section.tokens)
          .some(
            (token: {
              cssVar: string;
              light: { value: string };
              dark: { value: string };
            }) =>
              token.cssVar === "--primary" &&
              token.light.value === "#8b5cf6" &&
              token.dark.value === "#8b5cf6"
          );
      }, CREATOR_DRAFT_KEY);
      assert.equal(
        await simple
          .getByRole("region", { name: "Palette contrast", exact: true })
          .count(),
        0
      );
      assert.equal(
        await simple.locator('[aria-label="Palette example"]').count(),
        0
      );
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(
        ({ key, colors }) =>
          JSON.stringify(
            JSON.parse(localStorage.getItem(key)!).preset.colors
          ) === JSON.stringify(colors),
        { key: CREATOR_DRAFT_KEY, colors: oldColors }
      );
      await page.getByRole("button", { name: "Redo", exact: true }).click();
      await simple.getByRole("tab", { name: "Tokens", exact: true }).click();
      for (const section of content.preset.colors) {
        const group = simple.getByRole("button", {
          name: section.name,
          exact: true,
        });
        if ((await group.getAttribute("aria-expanded")) === "false")
          await group.click();
      }
      await assertWheelScroll(
        page,
        simple
          .getByRole("tabpanel", { name: "Tokens", exact: true })
          .locator('[data-slot="scroll-area-viewport"]')
      );
      await simple
        .getByRole("textbox", { name: "light value of --primary", exact: true })
        .waitFor();
      await page.setViewportSize({ width: 1440, height: 1000 });
      await simple
        .getByRole("tab", { name: "Components", exact: true })
        .click();
      const catalogue = simple.getByRole("region", {
        name: "Component catalogue",
        exact: true,
      });
      const catalogueViewport = catalogue.locator(
        '[data-slot="scroll-area-viewport"]'
      );
      assert.ok(
        (await catalogueViewport.boundingBox())!.height >= 288,
        "The component catalogue should not feel like a tiny clipped list"
      );
      await catalogue
        .getByText("Scroll for more components", { exact: true })
        .waitFor();
      const scrollbar = catalogue.getByLabel("Component catalogue scrollbar", {
        exact: true,
      });
      await scrollbar.waitFor();
      assert.equal(
        await scrollbar.evaluate(
          (element) => getComputedStyle(element).opacity
        ),
        "1"
      );
      await assertWheelScroll(page, catalogueViewport);
      const search = catalogue.getByRole("textbox", {
        name: "Search components",
        exact: true,
      });
      await search.fill("switch");
      await catalogue
        .getByRole("checkbox", { name: "Switches", exact: true })
        .waitFor();
      await search.fill("does-not-exist");
      await catalogue
        .getByText("No matching components.", { exact: true })
        .waitFor();
      await search.fill("");
      assert.equal(
        await catalogue
          .getByRole("checkbox", { name: "Buttons", exact: true })
          .isChecked(),
        true,
        "Filtering the catalogue must preserve selection"
      );
      await simple
        .getByRole("group", {
          name: "Component selection shortcuts",
          exact: true,
        })
        .getByRole("button", { name: "None", exact: true })
        .click();
      await simple
        .getByRole("checkbox", { name: "Buttons", exact: true })
        .check();
      await simple
        .getByRole("checkbox", { name: "Dialogs", exact: true })
        .check();
      assert.equal(
        await simple
          .getByRole("group", { name: "Shared width", exact: true })
          .count(),
        0,
        "Incompatible dimensions should be hidden"
      );
      const cardBefore = await page.evaluate(
        (key) =>
          JSON.stringify(JSON.parse(localStorage.getItem(key)!).edits.card),
        CREATOR_DRAFT_KEY
      );
      await simple
        .getByRole("group", { name: "Quick styles", exact: true })
        .getByRole("button", { name: "Terminal", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const draft = JSON.parse(localStorage.getItem(key) ?? "{}");
        return (
          draft.edits?.button?.partClasses?.Root?.includes("font-mono") &&
          draft.edits?.dialog?.partClasses?.Popup?.includes("tracking-wider")
        );
      }, CREATOR_DRAFT_KEY);
      assert.equal(
        await page.evaluate(
          (key) =>
            JSON.stringify(JSON.parse(localStorage.getItem(key)!).edits.card),
          CREATOR_DRAFT_KEY
        ),
        cardBefore
      );
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await page.waitForFunction(
        (key) =>
          !JSON.parse(
            localStorage.getItem(key)!
          ).edits?.button?.partClasses?.Root?.includes("font-mono"),
        CREATOR_DRAFT_KEY
      );
      await simple.getByRole("tab", { name: "Info", exact: true }).click();
      assert.equal(
        await simple.getByRole("textbox", { name: "Id", exact: true }).count(),
        0
      );
      await simple
        .getByRole("button", { name: "Technical details", exact: true })
        .click();
      assert.equal(
        await simple
          .getByRole("textbox", { name: "Id", exact: true })
          .isDisabled(),
        true
      );
      await page.setViewportSize({ width: 1024, height: 768 });
      for (const tab of ["Design", "Colors", "Components", "Info"]) {
        await simple.getByRole("tab", { name: tab, exact: true }).click();
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth
          ),
          true,
          tab
        );
      }
    } finally {
      await browser.close();
    }
  }
);
