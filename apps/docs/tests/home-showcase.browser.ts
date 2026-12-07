import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { CREATOR_DRAFT_KEY } from "../app/(creator)/preset/lib/creator-draft";
import { CREATOR_TOUR_KEY } from "../app/(creator)/preset/lib/creator-tour";
import { findShowcasePreset } from "../lib/showcase-presets";

const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
async function launch() {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  return chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
}

test("the homepage changes real preset styles without losing interactions or saving a draft", { timeout: 120_000 }, async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.addInitScript((key) => localStorage.setItem(key, "seen"), CREATOR_TOUR_KEY);
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    const hydrationErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && /hydrat/i.test(message.text())) hydrationErrors.push(message.text());
    });
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const showcase = page.getByRole("region", { name: "Same components. Entirely yours.", exact: true });
    await showcase.waitFor();
    const presets = showcase.getByRole("tablist", { name: "Demo preset" });
    const canvas = showcase.locator("[data-preset-demo]");
    const original = await canvas.evaluate((element) => ({
      font: getComputedStyle(element).fontFamily,
      radius: getComputedStyle(element).getPropertyValue("--radius"),
      primary: getComputedStyle(element).getPropertyValue("--primary"),
    }));
    const outside = await page.getByRole("heading", { level: 1 }).evaluate((element) => getComputedStyle(element).color);
    assert.equal(await canvas.locator('[data-slot="card"]').count(), 8);
    await showcase.getByRole("checkbox", { name: "Goal milestones" }).check();
    await showcase.getByRole("slider", { name: "Minimum payout" }).focus();
    await page.keyboard.press("ArrowRight");
    await showcase.getByRole("button", { name: "Save payout settings", exact: true }).click();
    await showcase.getByRole("status").getByText("Demo threshold saved at $275.", { exact: true }).waitFor();
    await showcase.getByRole("textbox", { name: "Notes", exact: true }).fill("Monthly studio expenses");
    await showcase.getByRole("button", { name: "Add $250 to travel fund" }).click();
    await showcase.getByText("75% funded", { exact: true }).waitFor();
    await showcase.getByRole("button", { name: "View this week" }).click();
    await showcase.getByRole("img", { name: /^Weekly contributions/ }).waitFor();
    await showcase.getByRole("textbox", { name: "Chat message" }).fill("Let’s design an onboarding flow.");
    await showcase.getByRole("button", { name: "Send message" }).click();
    await showcase.getByRole("list", { name: "Demo conversation" }).getByText("Let’s design an onboarding flow.", { exact: true }).waitFor();
    await showcase.getByRole("textbox", { name: "Invite a teammate" }).fill("taylor@example.com");
    await showcase.getByRole("button", { name: "Invite to workspace", exact: true }).click();
    await showcase.getByText("4 members · Studio workspace", { exact: true }).waitFor();
    await showcase.getByRole("textbox", { name: "Invite a teammate" }).fill("taylor@example.com");
    await showcase.getByRole("button", { name: "Invite to workspace", exact: true }).click();
    assert.equal(await showcase.getByRole("textbox", { name: "Invite a teammate" }).inputValue(), "taylor@example.com", "A duplicate invitation is not added or cleared");
    await showcase.getByText("4 members · Studio workspace", { exact: true }).waitFor();
    await showcase.getByRole("switch", { name: "Email updates" }).uncheck();
    await showcase.getByRole("switch", { name: "Yearly billing" }).check();
    await showcase.getByRole("button", { name: "Choose Studio", exact: true }).click();
    await showcase.getByRole("status").getByText("Studio selected: $144, billed yearly. No charge was made.", { exact: true }).waitFor();
    await showcase.getByRole("button", { name: "View all transactions" }).click();
    await showcase.getByText("Font licensing", { exact: true }).waitFor();
    assert.equal(await presets.getByRole("tab").count(), 3);
    assert.equal(await presets.getByRole("tab", { name: "Default", exact: true }).getAttribute("aria-selected"), "true");
    assert.equal(await showcase.locator("style").first().textContent(), "", "Default does not inject a theme");
    assert.equal(await showcase.getByRole("link", { name: "Open Creator", exact: true }).getAttribute("href"), "/preset/create");
    for (const name of ["coss", "Atelier"]) {
      await presets.getByRole("tab", { name, exact: true }).click();
      assert.equal(await presets.getByRole("tab", { name, exact: true }).getAttribute("aria-selected"), "true");
      assert.equal(await showcase.getByRole("tabpanel", { name, exact: true }).count(), 1);
      const styled = await canvas.evaluate((element) => ({
        font: getComputedStyle(element).fontFamily,
        radius: getComputedStyle(element).getPropertyValue("--radius"),
        primary: getComputedStyle(element).getPropertyValue("--primary"),
      }));
      assert.notEqual(styled.font, original.font);
      assert.notEqual(styled.radius, original.radius);
      assert.notEqual(styled.primary, original.primary);
      assert.equal(await showcase.getByRole("checkbox", { name: "Goal milestones" }).isChecked(), true);
      assert.equal(await showcase.getByRole("textbox", { name: "Notes", exact: true }).inputValue(), "Monthly studio expenses");
      await showcase.getByText("4 members · Studio workspace", { exact: true }).waitFor();
      await showcase.getByRole("list", { name: "Demo conversation" }).getByText("Let’s design an onboarding flow.", { exact: true }).waitFor();
      assert.equal(await showcase.getByRole("switch", { name: "Email updates" }).isChecked(), false);
      assert.equal(await showcase.getByRole("switch", { name: "Yearly billing" }).isChecked(), true);
      assert.equal(await page.getByRole("heading", { level: 1 }).evaluate((element) => getComputedStyle(element).color), outside);
    }
    await presets.getByRole("tab", { name: "Default", exact: true }).click();
    assert.equal(await showcase.locator("style").first().textContent(), "", "Returning to Default removes all preset variables");
    assert.deepEqual(await canvas.evaluate((element) => ({
      font: getComputedStyle(element).fontFamily,
      radius: getComputedStyle(element).getPropertyValue("--radius"),
      primary: getComputedStyle(element).getPropertyValue("--primary"),
    })), original);
    await presets.getByRole("tab", { name: "coss", exact: true }).click();
    await page.waitForFunction(() => {
      const button = document.querySelector('[data-preset-demo="coss"] [data-slot="button"]');
      return button && getComputedStyle(button).boxShadow.includes("inset");
    });
    const componentStyles = await canvas.evaluate((element) => {
      const button = element.querySelector('[data-slot="button"]')!;
      const card = element.querySelector('[data-slot="card"]')!;
      const footer = element.querySelector('[data-slot="card-footer"]')!;
      const input = element.querySelector('[data-slot="input"]')!;
      const thumb = element.querySelector('[data-slot="switch-thumb"]')!;
      return {
        button: getComputedStyle(button).boxShadow,
        cardHighlight: getComputedStyle(card, "::before").boxShadow,
        footerPadding: getComputedStyle(footer).paddingLeft,
        footerBottomPadding: getComputedStyle(footer).paddingBottom,
        input: getComputedStyle(input).boxShadow,
        thumb: getComputedStyle(thumb).width,
      };
    });
    assert.match(componentStyles.button, /inset/);
    assert.notEqual(componentStyles.cardHighlight, "none");
    assert.equal(componentStyles.footerPadding, "24px");
    assert.equal(componentStyles.footerBottomPadding, "0px");
    assert.notEqual(componentStyles.input, "none");
    assert.equal(componentStyles.thumb, "16px");
    assert.equal(await canvas.locator('[data-slot="card-frame"]').count(), 0);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), null);
    assert.deepEqual(hydrationErrors, [], "Dark-mode SSR hydrates without mismatching preset colors");
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await presets.evaluate((element) => {
        const underline = element.querySelector('[data-slot="tabs-indicator"]')!;
        const strip = element.parentElement!.parentElement!;
        return Math.abs(underline.getBoundingClientRect().bottom - strip.getBoundingClientRect().bottom) <= 1;
      }), `The underline sits on the grid separator at ${width}px`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `No horizontal page overflow at ${width}px`);
      assert.equal(await showcase.locator("[data-showcase-intersection]:visible").count(), 6, `Grid junctions are marked without duplicate side rails at ${width}px`);
      const panelWidth = await showcase.getByRole("tabpanel").evaluate((element) => element.getBoundingClientRect().width);
      const sectionWidth = await showcase.evaluate((element) => element.getBoundingClientRect().width);
      assert.ok(Math.abs(panelWidth - Math.min(sectionWidth, 1440)) < 1, "The demo uses the full grid width without side gutters");
    }
    assert.ok(await showcase.locator('[data-slot="border-flash"]').count() >= 3);
    assert.equal(await showcase.getByRole("tabpanel").locator(':scope > [data-slot="border-flash"]').count(), 0, "The gallery reuses global side rails instead of drawing duplicate borders");
    assert.ok(await page.locator('main > [data-slot="border-flash-frame"] [data-slot="border-flash"]').evaluateAll((elements) =>
      elements.length > 0 && elements.every((element) => getComputedStyle(element).borderLeftStyle === "solid")
    ), "The global frame preserves its solid borders");
    await presets.getByRole("tab", { name: "coss", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(() => document.querySelector('[data-preset-demo]')?.getAttribute("data-preset-demo") === "atelier");
    assert.equal(await presets.getByRole("tab", { name: "Atelier", exact: true }).getAttribute("aria-selected"), "true");
    await showcase.getByRole("link", { name: "Customize this preset", exact: true }).click();
    await page.waitForFunction(
      () => document.querySelector<HTMLInputElement>('input[aria-label="Preset name"]')?.value === "Atelier",
      undefined,
      { timeout: 60_000 }
    );
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).preset.name === "Atelier";
    }, CREATOR_DRAFT_KEY);
    assert.equal(new URL(page.url()).searchParams.has("preset"), false, "Refreshing will resume the draft, not reapply the example");
  } finally {
    await browser.close();
  }
});

test("customizing an example never silently replaces an existing Creator draft", { timeout: 120_000 }, async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.addInitScript((key) => localStorage.setItem(key, "seen"), CREATOR_TOUR_KEY);
    await page.goto(`${baseUrl}/preset/create`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    await name.fill("My existing work");
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).preset.name === "My existing work";
    }, CREATOR_DRAFT_KEY);
    const original = await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY);
    await page.goto(`${baseUrl}/preset/create?preset=atelier`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Start with Atelier", exact: true }).waitFor();
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), original);
    await page.getByRole("button", { name: "Resume draft", exact: true }).click();
    assert.equal(await name.inputValue(), "My existing work");
    assert.equal(new URL(page.url()).searchParams.has("preset"), false);
    await page.goto(`${baseUrl}/preset/create?preset=atelier`, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "Start with Atelier", exact: true }).click();
    await page.waitForFunction(() => document.querySelector<HTMLInputElement>('input[aria-label="Preset name"]')?.value === "Atelier");
  } finally {
    await browser.close();
  }
});

test("the coss preset reaches the Creator with its component styles, not just its colors", { timeout: 120_000 }, async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.addInitScript((key) => localStorage.setItem(key, "seen"), CREATOR_TOUR_KEY);
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.getByRole("tab", { name: "coss", exact: true }).click();
    await page.locator('[data-preset-demo="coss"]').waitFor();
    await page.getByRole("link", { name: "Customize this preset", exact: true }).click();
    await page.waitForFunction((key) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).preset.name === "coss-inspired";
    }, CREATOR_DRAFT_KEY);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), CREATOR_DRAFT_KEY);
    const expected = findShowcasePreset("coss")!.preset;
    assert.deepEqual(saved.edits, expected.components);
    assert.deepEqual(saved.preset.colors, expected.colors);
    assert.notEqual(saved.preset.id, expected.id, "The Creator keeps its own draft identity");
    await page.getByRole("button", { name: "Card", exact: true }).click();
    await page.waitForFunction(() => {
      const iframe = document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]');
      return iframe?.contentDocument?.querySelector('[data-slot="card"]')?.classList.contains("rounded-2xl");
    }, undefined, { timeout: 60_000 });
    assert.equal(await page.frameLocator('iframe[title="Preset playground"]').locator('[data-slot="card-frame"]').count(), 0);
  } finally {
    await browser.close();
  }
});

test("coss colors resolve like the reference CSS in light and dark modes", { timeout: 120_000 }, async () => {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.getByRole("tab", { name: "coss", exact: true }).click();
    const canvas = page.locator('[data-preset-demo="coss"]');
    await canvas.waitFor();
    for (const dark of [false, true]) {
      if (await page.evaluate(() => document.documentElement.classList.contains("dark")) !== dark)
        await page.getByRole("button", { name: "Toggle theme", exact: true }).click();
      await page.waitForFunction((dark) => document.documentElement.classList.contains("dark") === dark, dark);
      const reference = {
        "--background": dark ? "color-mix(in srgb, var(--color-neutral-950) 97%, var(--color-white))" : "var(--color-neutral-50)",
        "--foreground": dark ? "var(--color-neutral-100)" : "var(--color-neutral-800)",
        "--primary-foreground": dark ? "var(--color-neutral-800)" : "var(--color-neutral-50)",
        "--card": dark ? "color-mix(in srgb, var(--background) 98%, var(--color-white))" : "var(--color-white)",
        "--muted": dark ? "color-mix(in srgb, var(--color-white) 4%, transparent)" : "color-mix(in srgb, var(--color-black) 4%, transparent)",
        "--muted-foreground": dark ? "color-mix(in srgb, var(--color-neutral-500) 90%, var(--color-white))" : "color-mix(in srgb, var(--color-neutral-500) 90%, var(--color-black))",
        "--border": dark ? "color-mix(in srgb, var(--color-white) 6%, transparent)" : "color-mix(in srgb, var(--color-black) 8%, transparent)",
        "--input": dark ? "color-mix(in srgb, var(--color-white) 8%, transparent)" : "color-mix(in srgb, var(--color-black) 10%, transparent)",
        "--destructive": dark ? "color-mix(in srgb, var(--color-red-500) 90%, var(--color-white))" : "var(--color-red-500)",
        "--destructive-foreground": dark ? "var(--color-red-400)" : "var(--color-red-700)",
        "--info": "var(--color-blue-500)",
        "--info-foreground": dark ? "var(--color-blue-400)" : "var(--color-blue-700)",
        "--success": "var(--color-emerald-500)",
        "--success-foreground": dark ? "var(--color-emerald-400)" : "var(--color-emerald-700)",
        "--warning": "var(--color-amber-500)",
        "--warning-foreground": dark ? "var(--color-amber-400)" : "var(--color-amber-700)",
        "--sidebar": dark ? "color-mix(in srgb, var(--color-neutral-950) 97%, var(--color-white))" : "var(--color-neutral-50)",
        "--sidebar-border": dark ? "color-mix(in srgb, var(--color-white) 5%, transparent)" : "color-mix(in srgb, var(--color-black) 6%, transparent)",
        "--sidebar-ring": "var(--color-neutral-400)",
      };
      const differences = await canvas.evaluate((element, expected) => {
        const reference = document.createElement("div");
        reference.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
        for (const [name, value] of Object.entries(expected)) reference.style.setProperty(name, value);
        const actualProbe = document.createElement("span");
        const referenceProbe = document.createElement("span");
        reference.append(referenceProbe);
        element.append(reference, actualProbe);
        const differences: string[] = [];
        for (const name of Object.keys(expected)) {
          const value = getComputedStyle(element).getPropertyValue(name);
          if (!value.trim() || !CSS.supports("color", value)) differences.push(`${name}: invalid or missing palette dependency`);
          actualProbe.style.color = referenceProbe.style.color = `var(${name})`;
          if (getComputedStyle(actualProbe).color !== getComputedStyle(referenceProbe).color) differences.push(name);
        }
        actualProbe.remove();
        reference.remove();
        return differences;
      }, reference);
      assert.deepEqual(differences, [], `Exact reference colors in ${dark ? "dark" : "light"} mode`);
    }
  } finally {
    await browser.close();
  }
});
