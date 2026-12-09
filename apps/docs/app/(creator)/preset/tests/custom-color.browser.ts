import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";

test("custom CSS colors can be applied, cancelled and edited inline", { timeout: 180_000 }, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const styleWarnings: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("semicolon")) {
      styleWarnings.push(message.text());
    }
  });
  try {
    await skipCreatorTour(page);
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=default`, {
      waitUntil: "domcontentloaded", timeout: 60_000,
    });
    await page.getByRole("button", { name: "Colors", exact: true }).click();
    const swatch = page.getByRole("button", { name: /^Edit custom CSS color:/ }).first();
    const inline = page.getByRole("textbox", { name: /^light value of/ }).first();
    const original = await inline.inputValue();
    await swatch.click();
    const editor = page.getByRole("textbox", { name: "Custom CSS color value", exact: true });
    assert.equal(await editor.inputValue(), original);

    await editor.fill("not-a-color");
    assert.equal(await page.getByRole("button", { name: "Apply", exact: true }).isEnabled(), false);
    await page.getByRole("button", { name: "Use color-mix example", exact: true }).click();
    const expression = "color-mix(in srgb, var(--background) 98%, var(--color-white))";
    assert.equal(await editor.inputValue(), expression);
    // Pasting the final semicolon from a declaration is supported too.
    await editor.fill(`${expression};`);
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    assert.equal(await inline.inputValue(), expression);

    await swatch.click();
    assert.equal(await editor.inputValue(), expression);
    await editor.fill("var(--primary)");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    assert.equal(await inline.inputValue(), expression);

    await inline.fill("var(--foreground)");
    await swatch.click();
    assert.equal(await editor.inputValue(), "var(--foreground)");
    await editor.fill("oklch(0.7 0.1 200)");
    await editor.press("ControlOrMeta+Enter");
    assert.equal(await inline.inputValue(), "oklch(0.7 0.1 200)");

    await inline.fill(`${expression};   `);
    assert.equal(await inline.inputValue(), expression);
    await swatch.click();
    assert.equal(await editor.inputValue(), expression);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    // Spaces must remain typeable in expressions entered in the inline field.
    await inline.fill("color-mix(in srgb, ");
    assert.equal(await inline.inputValue(), "color-mix(in srgb, ");
    assert.deepEqual(styleWarnings, []);
  } finally {
    await browser.close();
  }
});
