import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { createStore } from "jotai";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { skipCreatorTour } from "./helpers/creator-tour";

test(
  "Simple exposes Buttons and Fields families and applies changes to the complete selected family",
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
      await editor
        .getByRole("group", { name: "Shared corners", exact: true })
        .getByRole("button", { name: "Round", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const edits = JSON.parse(localStorage.getItem(key)!).edits;
        return [
          ["input", "Root"],
          ["textarea", "Root"],
          ["combobox", "Input"],
          ["autocomplete", "Input"],
        ].every(([component, part]) =>
          edits[component]?.partClasses?.[part]?.includes("rounded-xl")
        );
      }, CREATOR_DRAFT_KEY);
      const saved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).edits,
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(saved.button, content.edits.button);
      assert.deepEqual(saved.select, content.edits.select);
      await search.fill("");
      await none.click();
      await catalogue
        .getByRole("checkbox", { name: "Buttons", exact: true })
        .check();
      await editor
        .getByText("1 selection · 2 components affected", { exact: true })
        .waitFor();
      await editor
        .getByRole("group", { name: "Shared corners", exact: true })
        .getByRole("button", { name: "Square", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const edits = JSON.parse(localStorage.getItem(key)!).edits;
        return (
          edits.button?.partClasses?.Root?.includes("rounded-none") &&
          edits.select?.partClasses?.Trigger?.includes("rounded-none")
        );
      }, CREATOR_DRAFT_KEY);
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
