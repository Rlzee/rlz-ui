import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";

test(
  "individual part edits identify shared styles before applying and in the group member list",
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
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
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
      await selectCreatorComponent(page, "Select");
      await page.getByRole("button", { name: "Classes", exact: true }).click();
      const item = page.locator(
        '#editor-component button[title="select-item"]'
      );
      assert.ok(
        await item.getByLabel("Part of a style group", { exact: true }).count()
      );
      await item.click();
      await page
        .getByRole("button", { name: "Edit classes of Item", exact: true })
        .click();
      const grouped = page.getByRole("region", {
        name: "Grouped Tailwind classes",
      });
      const shared = grouped.getByRole("button", {
        name: "Edit py-2",
        exact: true,
      });
      assert.ok(
        (await shared.getAttribute("title"))?.includes("Selection items")
      );
      await page.getByRole("tab", { name: "Raw", exact: true }).click();
      const raw = page.locator(".cm-content");
      const original = await raw.innerText();
      const notice = page
        .getByRole("region", { name: "Style group membership" })
        .last();
      await raw.fill(`${original} outline-offset-8`);
      await notice
        .getByText("Shared classes unchanged", { exact: true })
        .waitFor();
      assert.equal(
        await notice
          .getByText("Shared styles differ — review this part", { exact: true })
          .count(),
        0
      );
      await raw.fill(
        `${original.replace(/\bpy-2\b/, "py-3")} outline-offset-8`
      );
      await notice
        .getByText("Shared styles differ — review this part", { exact: true })
        .waitFor();
      await notice
        .locator("summary")
        .filter({ hasText: "Selection items" })
        .click();
      assert.ok((await notice.innerText()).includes("py-2"));
      assert.ok((await notice.innerText()).includes("py-3"));
      await page
        .getByRole("button", { name: "Apply classes", exact: true })
        .click();
      await page.waitForFunction((key) => {
        const saved = JSON.parse(localStorage.getItem(key) ?? "null");
        return saved?.edits.select?.partClasses?.Item?.includes("py-3");
      }, CREATOR_DRAFT_KEY);
      const saved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!),
        CREATOR_DRAFT_KEY
      );
      assert.equal(
        saved.groups.find(
          (group: { id: string }) => group.id === "selection-items"
        ).values.py,
        "2"
      );
      assert.equal(saved.edits.combobox?.partClasses?.Item, undefined);
      assert.equal(saved.edits.autocomplete?.partClasses?.Item, undefined);
      assert.ok(
        await item.getByLabel("Shared styles differ", { exact: true }).count()
      );

      await page
        .getByRole("button", { name: "Style groups", exact: true })
        .click();
      await page
        .getByRole("combobox", { name: "Style group", exact: true })
        .click();
      await page
        .getByRole("option", { name: "Selection items", exact: true })
        .click();
      const warning = page.getByRole("alert", {
        name: "Style group differences",
      });
      await warning.waitFor();
      assert.ok((await warning.innerText()).includes("1 member differs"));
      await page
        .getByRole("button", {
          name: "Apply saved settings to all members",
          exact: true,
        })
        .click();
      await warning.waitFor({ state: "hidden" });
      const restored = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!),
        CREATOR_DRAFT_KEY
      );
      assert.ok(restored.edits.select.partClasses.Item.includes("py-2"));
      assert.ok(
        restored.edits.select.partClasses.Item.includes("outline-offset-8")
      );
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
);
