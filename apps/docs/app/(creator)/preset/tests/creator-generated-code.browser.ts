import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";

test("Add Code shows live transformed source, follows selection and downloads exactly the generated file", { timeout: 180_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const base = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
  try {
    await skipCreatorTour(page);
    await page.goto(`${base}/preset/create?preset=default`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await selectCreatorComponent(page, "Button");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByRole("menuitem", { name: "Code", exact: true }).click();
    assert.equal(await page.getByRole("tab", { name: "Code", exact: true }).getAttribute("aria-selected"), "true");
    const region = page.getByRole("region", { name: "Generated component code" });
    await region.locator('[data-generated-status="ready"]').waitFor({ timeout: 60_000 });
    assert.equal(await region.locator('[contenteditable="true"],textarea').count(), 0);
    assert.equal(await region.getByRole("button", { name: "Copy", exact: true }).count(), 1);
    assert.ok((await region.locator('[data-generated-component="button"]').textContent())!.includes('variant: "primary"'));
    await page.getByRole("checkbox", { name: "Default Variant: outline", exact: true }).check();
    await page.waitForFunction(() =>
      document.querySelector('[data-generated-component="button"]')?.textContent?.includes('variant: "outline"'),
      undefined, { timeout: 60_000 });

    await selectCreatorComponent(page, "Input");
    await region.locator('[data-generated-component="input"]').waitFor({ timeout: 60_000 });
    assert.equal(await region.locator('[data-generated-component="button"]').count(), 0);
    await page.getByRole("button", { name: "Classes of primary", exact: true }).click();
    await page.getByRole("button", { name: "Edit classes of primary", exact: true }).click();
    await page.getByRole("tab", { name: "Raw", exact: true }).click();
    await page.locator(".cm-content").fill("bg-cyan-500");
    await page.getByRole("button", { name: "Apply classes", exact: true }).click();
    await page.getByRole("tab", { name: "Code", exact: true }).click();
    await page.waitForFunction(() =>
      document.querySelector('[data-generated-component="input"]')?.textContent?.includes('primary: "bg-cyan-500"'),
      undefined, { timeout: 60_000 });
    const downloadEvent = page.waitForEvent("download");
    await region.getByRole("button", { name: "Download TSX", exact: true }).click();
    const download = await downloadEvent;
    assert.equal(download.suggestedFilename(), "input.tsx");
    const downloaded = await readFile((await download.path())!, "utf8");
    assert.ok(downloaded.includes('primary: "bg-cyan-500"'));
    assert.ok(!downloaded.includes("__rlzPreview"));
    await page.waitForFunction((key) =>
      JSON.parse(localStorage.getItem(key) ?? "null")?.edits.input?.variants?.variant?.some(
        (value: { classes?: string }) => value.classes === "bg-cyan-500"
      ), CREATOR_DRAFT_KEY);
    const edits = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).edits, CREATOR_DRAFT_KEY);
    const response = await page.request.post(`${base}/preset/preview/source/code`, {
      headers: { origin: new URL(base).origin },
      data: { slug: "input", edits },
    });
    assert.equal(response.status(), 200);
    assert.equal(downloaded, (await response.json()).code);
    await page.getByRole("button", { name: "Close Code", exact: true }).click();
    assert.equal(await page.getByRole("tab", { name: "Code", exact: true }).count(), 0);
    assert.equal(await page.getByRole("tab", { name: "Preview", exact: true }).getAttribute("aria-selected"), "true");
  } finally {
    await browser.close();
  }
});
