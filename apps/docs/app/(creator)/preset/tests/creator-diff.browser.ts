import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";

test("Diff opens from Add, updates live, supports context and follows undo/redo", {
  timeout: 120_000,
}, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(page);
  try {
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=default`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    await name.waitFor();
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Diff", exact: true }).click();
    await page.getByRole("heading", { name: "No changes yet" }).waitFor();
    await name.fill("Diff theme");
    const diff = page.getByRole("tabpanel", { name: "Diff", exact: true });
    await diff.getByText("Preset info", { exact: true }).waitFor();
    assert.ok((await diff.innerText()).includes("Diff theme"));
    await diff.getByRole("button", { name: "Show unchanged lines", exact: true }).click();
    await diff.getByRole("button", { name: "Hide unchanged lines", exact: true }).waitFor();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await diff.getByRole("heading", { name: "No changes yet" }).waitFor();
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    await diff.getByText("Preset info", { exact: true }).waitFor();
    await diff.getByRole("button", { name: "Hide unchanged lines", exact: true }).click();

    // A color edit exercises a larger section, collapsed context and folding.
    await page.getByRole("button", { name: "Preset", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Edit JSON", exact: true }).click();
    const editor = dialog.locator("textarea");
    const preset = JSON.parse(await editor.inputValue());
    preset.colors[0].tokens[0].light.value = "#123456";
    preset.colors[0].tokens.push({
      ...structuredClone(preset.colors[0].tokens[0]),
      cssVar: "--diff-test",
      label: "Diff test",
    });
    await editor.fill(JSON.stringify(preset, null, 2));
    await dialog.getByRole("button", { name: "Apply", exact: true }).click();
    await page.keyboard.press("Escape");
    const colors = diff.locator("details").filter({
      has: page.getByText("Colors", { exact: true }),
    });
    const gap = colors.locator("td[rowspan]").filter({ hasNot: page.locator("code") });
    await gap.first().waitFor();
    assert.ok(await gap.first().evaluate((cell) => (cell as HTMLTableCellElement).rowSpan > 1));
    const context = colors.getByRole("button", { name: /^Show \d+ unchanged lines$/ }).first();
    await context.waitFor();
    const cellsBefore = await colors.getByRole("cell").count();
    await context.click();
    assert.ok(await colors.getByRole("cell").count() > cellsBefore);
    await colors.locator("summary").click();
    assert.equal(await colors.getByRole("table").isVisible(), false);
    await colors.locator("summary").click();
    assert.equal(await colors.getByRole("table").isVisible(), true);

    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    await page.getByRole("tab", { name: "Diff", exact: true }).click();
    assert.ok((await diff.innerText()).includes("Diff theme"));
    await page.getByRole("button", { name: "Close Diff", exact: true }).click();
    assert.equal(await page.getByRole("tab", { name: "Diff", exact: true }).count(), 0);
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Diff", exact: true }).click();
    await page.getByRole("tabpanel", { name: "Diff", exact: true }).getByText("Preset info", { exact: true }).waitFor();
    assert.equal(await page.getByRole("tab", { name: "Diff", exact: true }).count(), 1);
  } finally {
    await browser.close();
  }
});
