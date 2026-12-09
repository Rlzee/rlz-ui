import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { skipCreatorTour } from "./helpers/creator-tour";
import { CREATOR_DRAFT_KEY } from "../lib/creator-draft";

test("typing defers history serialization; hidden review panels freeze and refresh on return", {
  timeout: 120_000,
}, async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors: string[] = [];
  let workers = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("worker", () => workers++);
  await skipCreatorTour(page);
  try {
    await page.goto(`${process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"}/preset/create?preset=default`, {
      waitUntil: "domcontentloaded", timeout: 90_000,
    });
    const name = page.getByRole("textbox", { name: "Preset name", exact: true });
    await name.fill("Performance baseline");
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? "null")?.preset.name === "Performance baseline", CREATOR_DRAFT_KEY);
    for (const tab of ["Diff", "History"]) {
      await page.getByRole("button", { name: "Add", exact: true }).click();
      await page.getByRole("menuitem", { name: tab, exact: true }).click();
    }
    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    const hiddenHistory = page.getByRole("tabpanel", { name: "History", includeHidden: true });
    const previous = await hiddenHistory.textContent();
    await name.focus();
    await page.evaluate(() => {
      const stringify = JSON.stringify;
      Reflect.set(window, "__historySerializations", 0);
      JSON.stringify = function (value: unknown, ...args: unknown[]) {
        if (value && typeof value === "object" && "review" in value &&
            (value as { review?: { history?: unknown } }).review?.history) {
          Reflect.set(window, "__historySerializations", Reflect.get(window, "__historySerializations") + 1);
        }
        return Reflect.apply(stringify, JSON, [value, ...args]);
      } as typeof JSON.stringify;
    });
    await name.pressSequentially(" edited", { delay: 0 });
    assert.equal(await page.evaluate(() => Reflect.get(window, "__historySerializations")), 0);
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key) ?? "null")?.preset.name === "Performance baseline edited", CREATOR_DRAFT_KEY);
    assert.equal(await hiddenHistory.textContent(), previous, "Hidden history does not recompute its rendered entries");
    await page.getByRole("tab", { name: "History", exact: true }).click();
    await page.getByRole("list", { name: "Draft actions" }).getByText("Performance baseline edited", { exact: false }).first().waitFor();
    await page.getByRole("tab", { name: "Preview", exact: true }).click();
    await page.frameLocator('iframe[title="Preset playground"]').getByText(
      "Choose a component or a foundation to preview your preset.", { exact: true }
    ).waitFor();
    assert.ok(workers >= 1, "The canvas creates a background CSS worker");
    const compileURL = "/preset/preview/source/compile";
    let compilations = 0;
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === compileURL) compilations++;
    });
    const response = page.waitForResponse((response) =>
      new URL(response.url()).pathname === compileURL && response.request().postDataJSON().slug === "button"
    );
    await page.evaluate((key) => {
      const draft = JSON.parse(localStorage.getItem(key)!);
      const state = {
        preset: draft.preset, groups: draft.groups, edits: {}, selectedGroup: "",
        selected: { id: "button" }, dark: false,
      };
      Reflect.set(window, "__performanceState", state);
      document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]')!.contentWindow!
        .postMessage({ type: "rlz:playground:state", state }, location.origin);
    }, CREATOR_DRAFT_KEY);
    assert.equal((await response).status(), 200);
    const canvas = page.frameLocator('iframe[title="Preset playground"]');
    await canvas.locator('[data-source-preview="button"] section[aria-label="Preset preview"]').waitFor();
    const compiled = compilations;
    await page.evaluate(() => {
      const state = Reflect.get(window, "__performanceState");
      state.edits = { button: { props: { loading: "true" } } };
      document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]')!.contentWindow!
        .postMessage({ type: "rlz:playground:state", state }, location.origin);
    });
    const frame = page.frames().find((frame) => new URL(frame.url()).pathname === "/preset/preview")!;
    await frame.waitForFunction(() =>
      document.querySelector<HTMLButtonElement>('[data-preview-scenario="button"] button')?.disabled
    );
    await page.waitForTimeout(300);
    assert.equal(compilations, compiled, "Runtime-only props do not request new source");
    await page.evaluate(() => {
      const state = Reflect.get(window, "__performanceState");
      state.edits.button.partClasses = { Root: "min-w-[137px]" };
      document.querySelector<HTMLIFrameElement>('iframe[title="Preset playground"]')!.contentWindow!
        .postMessage({ type: "rlz:playground:state", state }, location.origin);
    });
    await frame.waitForFunction(() => {
      const button = document.querySelector('[data-preview-scenario="button"] button');
      return button && getComputedStyle(button).minWidth === "137px";
    });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
