import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium, type Page } from "playwright";
import { createStore } from "jotai";
import { CREATOR_DRAFT_KEY, type CreatorDraft } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";

const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
const nameInput = (page: Page) => page.getByRole("textbox", { name: "Preset name", exact: true });
async function openReview(page: Page, tab: "History" | "Diff") {
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("menuitem", { name: tab, exact: true }).click();
  return page.getByRole("tabpanel", { name: tab, exact: true });
}
async function reloadAndResume(page: Page) {
  await page.reload();
  await page.getByRole("button", { name: "Resume draft", exact: true }).click();
  await nameInput(page).waitFor();
}
async function browser() {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  return chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
}

test("reload preserves Diff, history, timestamps and undone steps, even when the design is back to default", {
  timeout: 120_000,
}, async () => {
  const instance = await browser();
  const page = await instance.newPage({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(page);
  try {
    await page.goto(`${baseUrl}/preset/create?preset=default`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await nameInput(page).waitFor();
    const originalName = await nameInput(page).inputValue();
    await nameInput(page).fill("Persistent theme");
    await page.getByRole("textbox", { name: "Description", exact: true }).fill("Persistent description");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    let history = await openReview(page, "History");
    await history.getByText("Undone", { exact: true }).waitFor();
    const times = await history.locator("time").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime")));
    const beforeDiff = await openReview(page, "Diff");
    const beforeText = await beforeDiff.locator("table").innerText();
    // Reload before the debounce is guaranteed to have elapsed: pagehide must
    // flush the current cursor and baseline along with the design.
    await reloadAndResume(page);
    assert.equal(await nameInput(page).inputValue(), "Persistent theme");
    const diff = await openReview(page, "Diff");
    assert.equal(await diff.locator("table").innerText(), beforeText);
    history = await openReview(page, "History");
    assert.deepEqual(await history.locator("time").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime"))), times);
    await history.getByText("Undone", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    assert.equal(await page.getByRole("textbox", { name: "Description", exact: true }).inputValue(), "Persistent description");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    assert.equal(await nameInput(page).inputValue(), originalName);
    await reloadAndResume(page);
    assert.equal(await nameInput(page).inputValue(), originalName);
    assert.equal(await page.getByRole("button", { name: "Redo", exact: true }).isEnabled(), true);
    history = await openReview(page, "History");
    assert.equal(await history.getByText("Undone", { exact: true }).count(), 2);
    await page.getByRole("button", { name: "Redo", exact: true }).click();
    assert.equal(await nameInput(page).inputValue(), "Persistent theme");
    await page.getByRole("textbox", { name: "Description", exact: true }).fill("New branch");
    await reloadAndResume(page);
    history = await openReview(page, "History");
    assert.equal(await history.getByText("Undone", { exact: true }).count(), 0);
    assert.equal(await page.getByRole("button", { name: "Redo", exact: true }).isDisabled(), true);
    assert.equal(await page.getByRole("textbox", { name: "Description", exact: true }).inputValue(), "New branch");
    await page.reload();
    await page.getByRole("button", { name: "Start fresh", exact: true }).click();
    await nameInput(page).waitFor();
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), CREATOR_DRAFT_KEY), null);
    history = await openReview(page, "History");
    await history.getByRole("heading", { name: "No changes yet", exact: true }).waitFor();
  } finally {
    await instance.close();
  }
});

test("older drafts keep their design and explicitly compare to defaults without inventing past actions", {
  timeout: 120_000,
}, async () => {
  const instance = await browser();
  const page = await instance.newPage({ viewport: { width: 1600, height: 1000 } });
  await skipCreatorTour(page);
  try {
    await page.goto(`${baseUrl}/preset/create?preset=default`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await nameInput(page).waitFor();
    const content = structuredClone(createStore().get(creatorDraftContentAtom));
    content.preset.name = "Older draft";
    content.preset.base.layout.radius = 2;
    const draft: CreatorDraft = { ...content, version: 1, createdAt: 1000, updatedAt: 2000 };
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: CREATOR_DRAFT_KEY, raw: JSON.stringify(draft) });
    await reloadAndResume(page);
    assert.equal(await nameInput(page).inputValue(), "Older draft");
    const diff = await openReview(page, "Diff");
    await diff.getByText(/compared with the default preset/).waitFor();
    await diff.getByText("Base styles", { exact: true }).waitFor();
    let history = await openReview(page, "History");
    await history.getByText(/Earlier history is unavailable/).waitFor();
    assert.equal(await history.locator("li").count(), 1);
    await nameInput(page).fill("Older draft continued");
    await reloadAndResume(page);
    history = await openReview(page, "History");
    await history.getByRole("heading", { name: "Preset renamed", exact: true }).waitFor();
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), CREATOR_DRAFT_KEY);
    assert.equal(stored.preset.base.layout.radius, 2);
    assert.equal(stored.review.baselineOrigin, "default");
  } finally {
    await instance.close();
  }
});
