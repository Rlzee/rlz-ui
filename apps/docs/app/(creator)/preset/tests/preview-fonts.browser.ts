import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import {
  PLAYGROUND_READY,
  PLAYGROUND_STATE,
  type PlaygroundState,
} from "@creator/features/live-preview/lib/playground-state";

test(
  "preview loads fonts in its own document, applies heading/body families, and cleans up on clear",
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
      const page = await browser.newPage();
      const requested: string[] = [];
      // Controlled font responses keep this test independent of Google availability.
      await page.route("https://fonts.googleapis.com/**", async (route) => {
        const family = new URL(route.request().url()).searchParams
          .get("family")!
          .split(":")[0]!;
        requested.push(family);
        await route.fulfill({
          contentType: "text/css",
          body: `@font-face { font-family: "${family}"; src: local("Arial"), local("Liberation Sans"), local("DejaVu Sans"); font-weight: 100 900; }`,
        });
      });
      await page.addInitScript((ready) => {
        window.addEventListener("message", (event) => {
          if (event.origin === location.origin && event.data?.type === ready)
            Reflect.set(window, "__fontPreviewReady", true);
        });
      }, PLAYGROUND_READY);
      await page.route("**/__preview-font-test", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: '<!doctype html><iframe src="/preset/preview" style="width:1200px;height:900px"></iframe>',
        })
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/__preview-font-test`
      );
      await page.waitForFunction(() =>
        Reflect.get(window, "__fontPreviewReady")
      );
      const preset = structuredClone(defaultPreset);
      preset.recommendations = {
        ...preset.recommendations,
        typography: {
          fontHeading: "Lora",
          fontSans: "Roboto",
          fontMono: "Roboto Mono",
        },
      };
      const state: PlaygroundState = {
        preset,
        edits: {},
        selected: { id: "simple-overview" },
        groups: [],
        selectedGroup: "",
        dark: false,
      };
      const send = () =>
        page.evaluate(
          ({ state, type }) => {
            document
              .querySelector("iframe")!
              .contentWindow!.postMessage({ type, state }, location.origin);
          },
          { state, type: PLAYGROUND_STATE }
        );
      await send();
      const frame = page.frameLocator("iframe");
      await frame
        .getByRole("heading", { name: "Better together", exact: true })
        .waitFor();
      await page.waitForFunction(() => {
        const doc = document.querySelector("iframe")!.contentDocument!;
        const title = doc.querySelector('[data-slot="card-title"]');
        return (
          title &&
          getComputedStyle(title).fontFamily.includes("Lora") &&
          getComputedStyle(doc.body).fontFamily.includes("Roboto") &&
          doc.querySelectorAll("link[data-preview-font]").length === 3
        );
      });
      const loaded = await frame.locator("body").evaluate(async () => {
        await Promise.all(
          ["Lora", "Roboto", "Roboto Mono"].map((family) =>
            document.fonts.load(`16px "${family}"`)
          )
        );
        return ["Lora", "Roboto", "Roboto Mono"].every((family) =>
          document.fonts.check(`16px "${family}"`)
        );
      });
      assert.equal(loaded, true);
      assert.deepEqual([...new Set(requested)].sort(), [
        "Lora",
        "Roboto",
        "Roboto Mono",
      ]);
      state.preset.recommendations!.typography = {
        fontHeading: "",
        fontSans: "",
        fontMono: "",
      };
      await send();
      await page.waitForFunction(() => {
        const doc = document.querySelector("iframe")!.contentDocument!;
        return (
          doc.querySelectorAll("link[data-preview-font]").length === 0 &&
          !getComputedStyle(
            doc.querySelector('[data-slot="card-title"]')!
          ).fontFamily.includes("Lora")
        );
      });
    } finally {
      await browser.close();
    }
  }
);
