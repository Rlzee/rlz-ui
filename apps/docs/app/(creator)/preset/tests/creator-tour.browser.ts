import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import {
  CREATOR_TOUR_KEY,
  CREATOR_TOUR_KEYS,
  CREATOR_TOUR_STEPS,
  CREATOR_SIMPLE_TOUR_STEPS,
} from "@creator/features/tour/lib/creator-tour";
import { CREATOR_DRAFT_KEY } from "@creator/features/draft/lib/creator-draft";
import { createStore } from "jotai";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";

test(
  "the first-visit tour is skippable, replayable and leaves the preset unchanged",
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
        viewport: { width: 1280, height: 800 },
        reducedMotion: "no-preference",
      });
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create`,
        {
          waitUntil: "domcontentloaded",
          timeout: 60_000,
        }
      );
      const dialog = page.getByRole("dialog");
      await page
        .getByRole("button", { name: "New preset", exact: true })
        .click();
      await dialog
        .getByRole("heading", {
          name: CREATOR_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      const highlight = page.locator("[data-creator-tour-highlight]");
      await highlight.waitFor();
      const baseTransition = await dialog.evaluate((element) => ({
        properties: getComputedStyle(element).transitionProperty,
        duration: getComputedStyle(element).transitionDuration,
      }));
      assert.ok(baseTransition.properties.includes("scale"));
      assert.ok(baseTransition.properties.includes("opacity"));
      assert.equal(
        baseTransition.duration,
        "0.2s",
        "Keep the shared Dialog's opening/closing duration"
      );
      const initialCardLeft = await dialog.evaluate((element) =>
        parseFloat(getComputedStyle(element).left)
      );
      const name = page.getByRole("textbox", {
        name: "Preset name",
        includeHidden: true,
      });
      const initialName = await name.inputValue();
      const initialDraft = await page.evaluate(
        (key) => localStorage.getItem(key),
        CREATOR_DRAFT_KEY
      );
      for (let i = 0; i < CREATOR_TOUR_STEPS.length; i++) {
        const step = CREATOR_TOUR_STEPS[i];
        await dialog
          .getByRole("heading", { name: step.title, exact: true })
          .waitFor();
        await page
          .locator(`[data-creator-tour-highlight="${step.target}"]`)
          .waitFor();
        if (i === 1) {
          await dialog
            .getByRole("button", { name: "Previous", exact: true })
            .click();
          await dialog
            .getByRole("heading", {
              name: CREATOR_TOUR_STEPS[0].title,
              exact: true,
            })
            .waitFor();
          await dialog
            .getByRole("button", { name: "Next", exact: true })
            .click();
        }
        await dialog
          .getByRole("button", {
            name: i === CREATOR_TOUR_STEPS.length - 1 ? "Finish" : "Next",
            exact: true,
          })
          .click();
        if (i === 0) {
          await page.waitForFunction((initialCardLeft) => {
            const element = document.querySelector(
              "[data-creator-tour-highlight]"
            );
            const origin = document
              .querySelector('[data-creator-tour="explorer"]')!
              .getBoundingClientRect();
            const target = document
              .querySelector('[data-creator-tour="properties"]')!
              .getBoundingClientRect();
            const popup = document.querySelector('[role="dialog"]')!;
            const left = element?.getBoundingClientRect().left ?? 0;
            const cardLeft = parseFloat(getComputedStyle(popup).left);
            return (
              element?.getAttribute("data-creator-tour-highlight") ===
                "properties" &&
              left > origin.left + 1 &&
              left < target.left - 1 &&
              cardLeft > initialCardLeft + 1 &&
              cardLeft < target.right + 24 - 1
            );
          }, initialCardLeft);
          await page.waitForFunction(() => {
            const element = document.querySelector(
              "[data-creator-tour-highlight]"
            )!;
            const target = document
              .querySelector('[data-creator-tour="properties"]')!
              .getBoundingClientRect();
            return (
              Math.abs(element.getBoundingClientRect().left - target.left) < 0.5
            );
          });
        }
      }
      await dialog.waitFor({ state: "hidden" });
      assert.equal(await name.inputValue(), initialName);
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        initialDraft
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_TOUR_KEY
        ),
        "seen"
      );
      await page.getByRole("button", { name: "Help", exact: true }).click();
      await dialog
        .getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title })
        .waitFor();
      await page.emulateMedia({ reducedMotion: "reduce" });
      await dialog.getByRole("button", { name: "Next", exact: true }).click();
      await page.waitForFunction(() => {
        const highlight = document.querySelector(
          "[data-creator-tour-highlight]"
        )!;
        const target = document
          .querySelector('[data-creator-tour="properties"]')!
          .getBoundingClientRect();
        return (
          Math.abs(highlight.getBoundingClientRect().left - target.left) < 0.5
        );
      });
      assert.equal(
        await dialog.evaluate(
          (element) => getComputedStyle(element).transitionDuration
        ),
        "0.2s"
      );
      assert.equal(
        await dialog
          .locator('[data-slot="dialog-header"]')
          .evaluate((element) => getComputedStyle(element).animationName),
        "none"
      );
      await dialog
        .getByRole("button", { name: "Skip tour", exact: true })
        .click();
      await dialog.waitFor({ state: "hidden" });
      await page.reload();
      const resume = page.getByRole("button", {
        name: "Resume draft",
        exact: true,
      });
      if (await resume.isVisible()) await resume.click();
      else
        await page
          .getByRole("button", { name: "New preset", exact: true })
          .click();
      await page.getByRole("button", { name: "Help", exact: true }).waitFor();
      assert.equal(
        await page.locator("[data-creator-tour-highlight]").count(),
        0
      );
      await page.getByRole("button", { name: "Help", exact: true }).click();
      await dialog
        .getByRole("heading", { name: CREATOR_TOUR_STEPS[0].title })
        .waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      // Completing the legacy advanced tour must not suppress the Simple tour.
      await page.getByRole("tab", { name: "Simple", exact: true }).click();
      await dialog
        .getByRole("heading", {
          name: CREATOR_SIMPLE_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      await dialog
        .getByRole("button", { name: "Skip tour", exact: true })
        .click();
      await dialog.waitFor({ state: "hidden" });
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_TOUR_KEYS.simple
        ),
        "seen"
      );
    } finally {
      await browser.close();
    }
  }
);

test(
  "Simple has its own tour, Help keeps the mode, and tab navigation is restored",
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
        viewport: { width: 1440, height: 900 },
        reducedMotion: "no-preference",
      });
      const content = structuredClone(
        createStore().get(creatorDraftContentAtom)
      );
      content.preset.name = "Simple guided preset";
      await page.addInitScript(
        ({ key, raw }) => {
          if (window.top !== window) return;
          if (!sessionStorage.getItem("simple-tour-seeded")) {
            localStorage.setItem(key, raw);
            localStorage.setItem("rlz-creator-mode", JSON.stringify("simple"));
            sessionStorage.setItem("simple-tour-seeded", "true");
          }
        },
        {
          key: CREATOR_DRAFT_KEY,
          raw: JSON.stringify({
            ...content,
            version: 1,
            createdAt: 1000,
            updatedAt: 2000,
          }),
        }
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create`,
        { waitUntil: "domcontentloaded" }
      );
      assert.equal(
        await page.locator("[data-creator-tour-highlight]").count(),
        0
      );
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      const dialog = page.getByRole("dialog");
      const draftBefore = await page.evaluate(
        (key) => localStorage.getItem(key),
        CREATOR_DRAFT_KEY
      );
      let panelPosition: { x: number; y: number } | undefined;
      for (const [index, step] of CREATOR_SIMPLE_TOUR_STEPS.entries()) {
        await dialog
          .getByRole("heading", { name: step.title, exact: true })
          .waitFor();
        await page.waitForFunction(
          ({ target, anchor }) => {
            const element = document.querySelector(
              `[data-creator-tour="${anchor}"]`
            );
            const highlight = document.querySelector(
              `[data-creator-tour-highlight="${target}"]`
            );
            if (!element || !highlight) return false;
            const rect = element.getBoundingClientRect();
            const actual = highlight.getBoundingClientRect();
            return (
              rect.height > 0 &&
              Math.abs(actual.top - rect.top) < 1 &&
              Math.abs(actual.left - rect.left) < 1
            );
          },
          {
            target: step.target,
            anchor: "anchor" in step ? step.anchor : step.target,
          }
        );
        if (index === 0) {
          await dialog.evaluate(async (element) => {
            await Promise.all(
              element
                .getAnimations()
                .map((animation) => animation.finished.catch(() => {}))
            );
          });
          await page.waitForFunction(() => {
            const region = document
              .querySelector('[data-creator-tour="simple-properties"]')!
              .getBoundingClientRect();
            const popup = document
              .querySelector('[role="dialog"]')!
              .getBoundingClientRect();
            const left =
              region.right + 24 + popup.width <= window.innerWidth - 16
                ? region.right + 24
                : Math.max(16, region.left - popup.width - 24);
            const top = Math.max(
              16,
              Math.min(window.innerHeight - 340, region.top + 32)
            );
            return (
              Math.abs(popup.left - left) < 0.1 &&
              Math.abs(popup.top - top) < 0.1
            );
          });
          panelPosition = (await dialog.boundingBox())!;
        } else if (index < 4) {
          const positions = await page.evaluate(async () => {
            const samples: {
              left: number;
              top: number;
              highlightLeft: number;
              highlightTop: number;
            }[] = [];
            for (let frame = 0; frame < 36; frame++) {
              await new Promise<void>((resolve) =>
                requestAnimationFrame(() => resolve())
              );
              const popup = document
                .querySelector('[role="dialog"]')!
                .getBoundingClientRect();
              const highlight = document
                .querySelector("[data-creator-tour-highlight]")!
                .getBoundingClientRect();
              samples.push({
                left: popup.left,
                top: popup.top,
                highlightLeft: highlight.left,
                highlightTop: highlight.top,
              });
            }
            return samples;
          });
          for (const position of positions) {
            assert.ok(
              Math.abs(position.left - panelPosition!.x) < 1,
              `The tour card must stay still between property tabs: ${JSON.stringify(
                { index, original: panelPosition, actual: position }
              )}`
            );
            assert.ok(
              Math.abs(position.top - panelPosition!.y) < 1,
              "Changing tab content must not nudge the card vertically"
            );
            assert.ok(
              Math.abs(position.highlightLeft - positions[0]!.highlightLeft) < 1
            );
            assert.ok(
              Math.abs(position.highlightTop - positions[0]!.highlightTop) < 1
            );
          }
        }
        assert.equal(
          await page
            .getByRole("tab", {
              name: "Simple",
              exact: true,
              includeHidden: true,
            })
            .getAttribute("aria-selected"),
          "true"
        );
        if (index === 1) {
          await dialog
            .getByRole("button", { name: "Previous", exact: true })
            .click();
          await dialog
            .getByRole("heading", {
              name: CREATOR_SIMPLE_TOUR_STEPS[0].title,
              exact: true,
            })
            .waitFor();
          await page
            .locator(`[data-creator-tour="${CREATOR_SIMPLE_TOUR_STEPS[0].target}"]`)
            .waitFor({ state: "attached" });
          await dialog
            .getByRole("button", { name: "Next", exact: true })
            .click();
          await dialog
            .getByRole("heading", { name: step.title, exact: true })
            .waitFor();
        }
        await dialog
          .getByRole("button", {
            name:
              index === CREATOR_SIMPLE_TOUR_STEPS.length - 1
                ? "Finish"
                : "Next",
            exact: true,
          })
          .click();
      }
      await dialog.waitFor({ state: "hidden" });
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_DRAFT_KEY
        ),
        draftBefore
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_TOUR_KEYS.simple
        ),
        "seen"
      );
      assert.equal(
        await page.evaluate(
          (key) => localStorage.getItem(key),
          CREATOR_TOUR_KEYS.advanced
        ),
        null
      );
      const editor = page.getByRole("complementary", {
        name: "Simple editor",
        exact: true,
      });
      await editor
        .getByRole("tab", { name: "Components", exact: true })
        .click();
      await page.getByRole("button", { name: "Help", exact: true }).click();
      await dialog
        .getByRole("heading", {
          name: CREATOR_SIMPLE_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      await dialog.getByRole("button", { name: "Next", exact: true }).click();
      await dialog
        .getByRole("heading", {
          name: CREATOR_SIMPLE_TOUR_STEPS[1].title,
          exact: true,
        })
        .waitFor();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.equal(
        await editor
          .getByRole("tab", { name: "Components", exact: true })
          .getAttribute("aria-selected"),
        "true"
      );
      assert.equal(
        await page
          .getByRole("tab", { name: "Simple", exact: true })
          .getAttribute("aria-selected"),
        "true"
      );
      await page.reload({ waitUntil: "domcontentloaded" });
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await page.getByRole("button", { name: "Help", exact: true }).waitFor();
      assert.equal(
        await page.locator("[data-creator-tour-highlight]").count(),
        0
      );
      await page.getByRole("tab", { name: "Advanced", exact: true }).click();
      await dialog
        .getByRole("heading", {
          name: CREATOR_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      await dialog
        .getByRole("button", { name: "Skip tour", exact: true })
        .click();
      await dialog.waitFor({ state: "hidden" });
      await page.getByRole("tab", { name: "Simple", exact: true }).click();
      assert.equal(
        await page.locator("[data-creator-tour-highlight]").count(),
        0
      );
      await page.getByRole("button", { name: "Help", exact: true }).click();
      await dialog
        .getByRole("heading", {
          name: CREATOR_SIMPLE_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      await dialog
        .getByRole("button", { name: "Skip tour", exact: true })
        .click();
    } finally {
      await browser.close();
    }
  }
);

test(
  "the tour waits for the draft decision and remembers a skipped visit",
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
        viewport: { width: 1280, height: 800 },
      });
      const content = structuredClone(
        createStore().get(creatorDraftContentAtom)
      );
      content.preset.name = "My saved preset";
      await page.addInitScript(
        ({ key, raw }) => {
          localStorage.setItem(key, raw);
        },
        {
          key: CREATOR_DRAFT_KEY,
          raw: JSON.stringify({
            ...content,
            version: 1,
            createdAt: 1000,
            updatedAt: 2000,
          }),
        }
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/preset/create`,
        {
          waitUntil: "domcontentloaded",
          timeout: 60_000,
        }
      );
      await page
        .getByRole("heading", { name: "Recently edited", exact: true })
        .waitFor();
      assert.equal(
        await page.locator("[data-creator-tour-highlight]").count(),
        0
      );
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await page
        .getByRole("heading", {
          name: CREATOR_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      await page
        .getByRole("button", { name: "Skip tour", exact: true })
        .click();
      assert.equal(
        await page
          .getByRole("textbox", { name: "Preset name", exact: true })
          .inputValue(),
        "My saved preset"
      );
      await page.reload();
      await page
        .getByRole("button", { name: "Resume draft", exact: true })
        .click();
      await page.getByRole("button", { name: "Help", exact: true }).waitFor();
      assert.equal(
        await page.locator("[data-creator-tour-highlight]").count(),
        0
      );
      await page.getByRole("button", { name: "Help", exact: true }).click();
      await page
        .getByRole("heading", {
          name: CREATOR_TOUR_STEPS[0].title,
          exact: true,
        })
        .waitFor();
      await page.setViewportSize({ width: 500, height: 700 });
      await page
        .getByRole("heading", {
          name: "The Creator needs a wider screen",
          exact: true,
        })
        .waitFor();
      await page.setViewportSize({ width: 1280, height: 800 });
      await page
        .getByRole("button", { name: "Skip tour", exact: true })
        .click();
    } finally {
      await browser.close();
    }
  }
);
