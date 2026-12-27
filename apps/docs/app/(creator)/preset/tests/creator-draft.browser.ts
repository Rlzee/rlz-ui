import assert from "node:assert/strict";
import { skipCreatorTour } from "./helpers/creator-tour";
import { selectCreatorComponent } from "./helpers/creator-explorer";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright";
import { createStore } from "jotai";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { CREATOR_DRAFT_KEY, type CreatorDraft } from "@creator/features/draft/lib/creator-draft";
import { DEFAULT_ANIMATION } from "@creator/features/animation/lib/animation-model";

let browser: Browser;
const baseUrl = process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000";
before(async () => {
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  browser = await chromium.launch({
    headless: true,
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
});
after(async () => {
  await browser?.close();
});

async function open(page: Page) {
  await skipCreatorTour(page);
  await page.goto(`${baseUrl}/preset/create`, {
    waitUntil: "domcontentloaded",
    timeout: 120_000,
  });
  await page.getByRole("button", { name: "New preset", exact: true }).click();
}
const nameInput = (page: Page) =>
  page.getByRole("textbox", { name: "Preset name", exact: true });
async function saved(page: Page, name: string) {
  await page.waitForFunction(
    ({ key, name }) => {
      const raw = localStorage.getItem(key);
      return raw && JSON.parse(raw).preset.name === name;
    },
    { key: CREATOR_DRAFT_KEY, name }
  );
}
async function seed(page: Page, raw: string) {
  await open(page);
  await nameInput(page).waitFor();
  await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: CREATOR_DRAFT_KEY,
    raw,
  });
  await page.reload();
}

test(
  "the home lists starters, preserves drafts while browsing, and confirms replacement",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      await skipCreatorTour(page);
      await page.goto(`${baseUrl}/preset/create`, {
        waitUntil: "domcontentloaded",
      });
      await page.getByRole("heading", { name: "Recently edited" }).waitFor();
      assert.equal(await page.getByRole("dialog").count(), 0);
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        null
      );
      await page
        .getByRole("button", { name: "Start with Bloom", exact: true })
        .click();
      await nameInput(page).fill("Keep this draft");
      await saved(page, "Keep this draft");
      await page.reload();
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .waitFor();
      const raw = await page.evaluate(
        (key) => localStorage.getItem(key),
        CREATOR_DRAFT_KEY
      );
      await page
        .getByRole("button", { name: "Start with Terminal", exact: true })
        .click();
      const dialog = page.getByRole("dialog");
      await dialog
        .getByRole("heading", { name: "Replace your draft?", exact: true })
        .waitFor();
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        raw
      );
      await page
        .getByRole("button", { name: "Start with Terminal", exact: true })
        .click();
      await dialog
        .getByRole("button", { name: "Start with Terminal", exact: true })
        .click();
      await nameInput(page).waitFor();
      assert.equal(await nameInput(page).inputValue(), "Terminal");
    } finally {
      await page.close();
    }
  }
);

test(
  "Back from the workspace returns to the Creator home with the saved draft",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      await open(page);
      await nameInput(page).fill("Back home draft");
      await saved(page, "Back home draft");
      await page.getByRole("button", { name: "Back", exact: true }).click();
      await page
        .getByRole("heading", { name: "Make it yours.", exact: true })
        .waitFor();
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .waitFor();
      await page.getByText("Back home draft", { exact: true }).waitFor();
      assert.equal(await page.getByRole("dialog").count(), 0);
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await nameInput(page).waitFor();
      assert.equal(await nameInput(page).inputValue(), "Back home draft");
    } finally {
      await page.close();
    }
  }
);

test(
  "an untouched visit creates no draft and asks no resume question",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      await open(page);
      await nameInput(page).waitFor();
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        null
      );
      await page.reload();
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      await nameInput(page).waitFor();
      assert.equal(
        await page
          .getByRole("button", { name: "Resume draft", exact: true })
          .count(),
        0
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        null
      );
    } finally {
      await page.close();
    }
  }
);

test(
  "changes save automatically, reload offers resume, and start fresh removes the only draft",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      await open(page);
      await nameInput(page).fill("My local theme");
      await saved(page, "My local theme");
      const savedDraft = await page.evaluate(
        (key) => localStorage.getItem(key),
        CREATOR_DRAFT_KEY
      );
      await page.reload();
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .waitFor();
      assert.equal(await nameInput(page).count(), 0);
      const background = page.locator('input[aria-label="Preset name"]');
      assert.ok(
        await background.evaluate((element) => {
          return (
            element.closest("[inert]") !== null &&
            element.closest("[hidden]") !== null
          );
        }),
        "The editor remains hidden and non-interactive behind the workspace"
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        savedDraft
      );
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      assert.equal(await nameInput(page).inputValue(), "My local theme");
      await nameInput(page).fill("Last keystroke");
      // pagehide must flush even before the debounce finishes.
      await page.reload();
      await page.getByText("Last keystroke", { exact: true }).waitFor();
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Start fresh", exact: true })
        .click();
      await nameInput(page).waitFor();
      assert.notEqual(await nameInput(page).inputValue(), "Last keystroke");
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        null
      );
    } finally {
      await page.close();
    }
  }
);

test(
  "starting fresh returns the explorer to Info after client-side navigation",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      await skipCreatorTour(page);
      await page.goto(`${baseUrl}/`, {
        waitUntil: "domcontentloaded",
        timeout: 120_000,
      });
      await page.getByRole("link", { name: "Presets", exact: true }).click();
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      await nameInput(page).fill("Previous selection");
      await selectCreatorComponent(page, "Alert Dialog");
      await saved(page, "Previous selection");
      await page.goBack();
      await page.waitForURL(`${baseUrl}/`);
      await page.getByRole("link", { name: "Presets", exact: true }).click();
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Start fresh", exact: true })
        .click();
      await page.getByRole("heading", { name: "Info", exact: true }).waitFor();
    } finally {
      await page.close();
    }
  }
);

test(
  "resuming preserves component, group and animation edits in the next autosave",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      const content = structuredClone(
        createStore().get(creatorDraftContentAtom)
      );
      content.preset.name = "Complete draft";
      content.preset.base!.layout.radius = 1.25;
      content.edits = { button: { partClasses: { Root: "rounded-full" } } };
      content.groups.push({
        id: "mine",
        name: "My group",
        members: [],
        values: { gap: "4" },
      });
      content.animationSettings = {
        '["dialog","Popup","enter"]': {
          mode: "custom",
          animation: structuredClone(DEFAULT_ANIMATION),
        },
      };
      const draft: CreatorDraft = {
        ...content,
        version: 1,
        createdAt: 100,
        updatedAt: 200,
      };
      await seed(page, JSON.stringify(draft));
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await nameInput(page).fill("Complete draft updated");
      await saved(page, "Complete draft updated");
      const stored = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!),
        CREATOR_DRAFT_KEY
      );
      assert.deepEqual(stored.edits, content.edits);
      assert.deepEqual(stored.groups, content.groups);
      assert.deepEqual(stored.animationSettings, content.animationSettings);
      assert.equal(stored.preset.base.layout.radius, 1.25);
      assert.equal(stored.createdAt, 100);
    } finally {
      await page.close();
    }
  }
);

test(
  "invalid data is not silently overwritten, and quota failures do not create a draft",
  { timeout: 120_000 },
  async () => {
    const page = await browser.newPage();
    try {
      await seed(page, "{invalid");
      await page
        .getByText("Unable to read your draft", { exact: true })
        .waitFor();
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        "{invalid"
      );
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Start fresh", exact: true })
        .click();
      await nameInput(page).waitFor();
      await page.evaluate((key) => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (name, value) {
          if (name === key) {
            Reflect.set(window, "__draftWriteAttempted", true);
            throw new DOMException("Quota exceeded", "QuotaExceededError");
          }
          return setItem.call(this, name, value);
        };
      }, CREATOR_DRAFT_KEY);
      await nameInput(page).fill("Not saved");
      await page.waitForFunction(
        () => Reflect.get(window, "__draftWriteAttempted") === true
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        null
      );
    } finally {
      await page.close();
    }
  }
);

test(
  "two tabs cannot silently overwrite each other's local draft",
  { timeout: 120_000 },
  async () => {
    const context = await browser.newContext();
    const first = await context.newPage();
    const second = await context.newPage();
    try {
      await open(first);
      await nameInput(first).waitFor();
      await open(second);
      await nameInput(second).waitFor();
      await nameInput(first).fill("First tab");
      await saved(first, "First tab");
      await second.evaluate((key) => {
        const getItem = Storage.prototype.getItem;
        Storage.prototype.getItem = function (name) {
          if (name === key) Reflect.set(window, "__draftConflictChecked", true);
          return getItem.call(this, name);
        };
      }, CREATOR_DRAFT_KEY);
      await nameInput(second).fill("Second tab");
      await second.waitForFunction(
        () => Reflect.get(window, "__draftConflictChecked") === true
      );
      assert.equal(
        await second.evaluate(
          (key) => JSON.parse(localStorage.getItem(key)!).preset.name,
          CREATOR_DRAFT_KEY
        ),
        "First tab"
      );
    } finally {
      await context.close();
    }
  }
);
