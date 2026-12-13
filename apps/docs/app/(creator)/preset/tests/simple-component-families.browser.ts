import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { createStore } from "jotai";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Simple offers Gradient for compatible controls only",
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
      await editor
        .getByRole("tab", { name: "Components", exact: true })
        .click();
      const catalogue = editor.getByRole("region", {
        name: "Component catalogue",
        exact: true,
      });
      for (const name of ["Buttons", "Fields"]) {
        const choice = catalogue.getByRole("checkbox", { name, exact: true });
        await choice.waitFor();
        const layout = await choice.evaluate((element) => {
          const label = element.closest("label")!;
          const box = label.getBoundingClientRect();
          const checkbox = element.getBoundingClientRect();
          const heading = label
            .querySelector("span.min-w-0")!
            .getBoundingClientRect();
          const description = document.getElementById(
            element.getAttribute("aria-describedby")!
          )!;
          return {
            height: box.height,
            centered:
              Math.abs(
                checkbox.y +
                  checkbox.height / 2 -
                  heading.y -
                  heading.height / 2
              ) < 1,
            description: description.textContent,
            tooltip: label.title,
            fullWidth:
              Math.abs(
                box.width - label.parentElement!.getBoundingClientRect().width
              ) < 1,
            visibleDescription:
              getComputedStyle(description).position !== "absolute",
          };
        });
        assert.ok(
          layout.height <= 76,
          `${name} must remain compact with readable family details`
        );
        assert.equal(layout.centered, true);
        assert.equal(
          layout.fullWidth,
          true,
          "Control families use full-width rows"
        );
        assert.equal(layout.visibleDescription, true);
        assert.equal(
          layout.description,
          layout.tooltip,
          "Full family details are displayed directly"
        );
      }
      for (const label of ["Buttons", "Fields", "Toggles"])
        await catalogue
          .getByRole("checkbox", { name: label, exact: true })
          .waitFor();
      for (const label of [
        "Inputs",
        "Text areas",
        "Selects",
        "Comboboxes",
        "Autocomplete",
      ])
        assert.equal(
          await catalogue
            .getByRole("checkbox", { name: label, exact: true })
            .count(),
          0
        );
      assert.equal(
        await editor
          .getByRole("region", { name: "Composed controls", exact: true })
          .count(),
        0
      );
      const none = editor
        .getByRole("group", {
          name: "Component selection shortcuts",
          exact: true,
        })
        .getByRole("button", { name: "None", exact: true });
      await none.click();
      const search = catalogue.getByRole("textbox", {
        name: "Search components",
        exact: true,
      });
      await search.fill("autocomplete");
      const fields = catalogue.getByRole("checkbox", {
        name: "Fields",
        exact: true,
      });
      await fields.waitFor();
      await fields.check();
      await editor
        .getByText("1 selection · 4 components affected", { exact: true })
        .waitFor();
      assert.equal(
        await editor.getByLabel("Component part", { exact: true }).count(),
        0,
        "A family is edited together; individual part exceptions belong in Advanced"
      );
      const before = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).edits,
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(
        before,
        content.edits,
        "Selecting a family does not edit anything"
      );
      const quickStyles = editor.getByRole("region", {
        name: "Controls quick styles",
        exact: true,
      });
      await quickStyles.waitFor();
      const gradient = quickStyles.getByRole("button", {
        name: "Gradient",
        exact: true,
      });
      assert.equal(
        await gradient.count(),
        0,
        "Fields have no compatible Gradient"
      );
      for (const name of [
        "Layout",
        "Shape & effects",
        "Typography",
        "Motion",
      ]) {
        assert.equal(
          await editor.getByRole("button", { name, exact: true }).count(),
          0
        );
      }
      await search.fill("");
      await none.click();
      await catalogue
        .getByRole("checkbox", { name: "Buttons", exact: true })
        .check();
      await editor
        .getByText("1 selection · 2 components affected", { exact: true })
        .waitFor();
      assert.equal(await gradient.isEnabled(), true);
      await gradient.click();
      await page.waitForFunction(
        (key) =>
          JSON.parse(
            localStorage.getItem(key)!
          ).edits.button?.variants?.variant?.some(
            (option: { value: string; classes?: string }) =>
              option.value === "primary" &&
              option.classes?.includes("linear-gradient")
          ),
        CREATOR_DRAFT_KEY
      );
      const after = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).edits,
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(after.select, content.edits.select);
      assert.deepEqual(after.input, content.edits.input);
      assert.equal(await gradient.getAttribute("aria-pressed"), "true");
      await gradient.click();
      await page.waitForFunction(
        (key) =>
          !JSON.parse(
            localStorage.getItem(key)!
          ).edits.button?.variants?.variant?.some(
            (option: { classes?: string }) =>
              option.classes?.includes("linear-gradient")
          ),
        CREATOR_DRAFT_KEY
      );
      assert.equal(await gradient.getAttribute("aria-pressed"), "false");
      await gradient.click();
      assert.equal(await gradient.getAttribute("aria-pressed"), "true");
      const controlsGrid = quickStyles.locator(".grid");
      assert.equal(
        await controlsGrid
          .getByRole("button", { name: "Blur", exact: true })
          .count(),
        1
      );
      const gradientBox = (await gradient.boundingBox())!;
      const blurBox = (await controlsGrid
        .getByRole("button", { name: "Blur", exact: true })
        .boundingBox())!;
      assert.ok(
        Math.abs(gradientBox.y - blurBox.y) < 1,
        "Quick styles share a grid row"
      );
      const preview = page.frameLocator('iframe[title="Preset playground"]');
      const outlineButton = preview.getByRole("button", {
        name: "Add $250 to travel fund",
        exact: true,
      });
      await outlineButton.waitFor();
      assert.equal(
        await outlineButton.evaluate(
          (element) => getComputedStyle(element).backgroundImage
        ),
        "none",
        "Outline examples must not inherit the Primary gradient"
      );
      await catalogue
        .getByRole("button", { name: "Selection", exact: true })
        .click();
      for (const name of ["Switches", "Checkboxes"]) {
        await catalogue.getByRole("checkbox", { name, exact: true }).check();
      }
      const selectionProperties = editor.getByRole("region", {
        name: "Selection properties",
        exact: true,
      });
      await selectionProperties.waitFor();
      const selectionGradient = selectionProperties.getByRole("button", {
        name: "Gradient",
        exact: true,
      });
      await selectionGradient.click();
      await page.waitForFunction((key) => {
        const edits = JSON.parse(localStorage.getItem(key)!).edits;
        return (
          edits.switch?.partClasses?.Root?.includes(
            "data-checked:bg-[linear-gradient"
          ) &&
          edits.checkbox?.partClasses?.Indicator?.includes(
            "data-checked:bg-[linear-gradient"
          )
        );
      }, CREATOR_DRAFT_KEY);
      const groupedEdits = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).edits,
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(
        groupedEdits.button,
        after.button,
        "Selection action must not change Controls"
      );
      await none.click();
      assert.equal(
        await editor
          .getByRole("region", { name: "Selection properties", exact: true })
          .count(),
        0
      );
      assert.equal(
        await editor
          .getByRole("region", { name: "Controls properties", exact: true })
          .count(),
        0
      );
      await catalogue
        .getByRole("button", { name: "Indicators", exact: true })
        .click();
      await catalogue
        .getByRole("checkbox", { name: "Badges", exact: true })
        .check();
      const badgeProperties = editor.getByRole("region", {
        name: "Indicators properties",
        exact: true,
      });
      await badgeProperties
        .getByRole("button", { name: "Gradient", exact: true })
        .click();
      await page.waitForFunction(
        (key) =>
          JSON.parse(
            localStorage.getItem(key)!
          ).edits.badge?.variants?.variant?.some(
            (option: { value: string; classes?: string }) =>
              option.value === "primary" &&
              option.classes?.includes("linear-gradient")
          ),
        CREATOR_DRAFT_KEY
      );
      await editor
        .getByRole("group", {
          name: "Component selection shortcuts",
          exact: true,
        })
        .getByRole("button", { name: "Surfaces", exact: true })
        .click();
      const surfaces = editor.getByRole("region", {
        name: "Surfaces properties",
        exact: true,
      });
      await surfaces.getByRole("button", { name: "Blur", exact: true }).click();
      await page.waitForFunction(
        (key) =>
          JSON.parse(
            localStorage.getItem(key)!
          ).edits.popover?.partClasses?.Popup?.includes("backdrop-blur-md"),
        CREATOR_DRAFT_KEY
      );
      const blurred = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).edits,
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(blurred.card, content.edits.card);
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
