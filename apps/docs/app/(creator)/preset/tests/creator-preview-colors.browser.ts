import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { chromium } from "playwright";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { applyPalette, generatePalette } from "@creator/features/colors/lib/palette";
import {
  PLAYGROUND_READY,
  PLAYGROUND_STATE,
  type PlaygroundState,
} from "@creator/features/live-preview/lib/playground-state";

test(
  "preview inherits body and surface text colors without adding foreground classes",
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
        viewport: { width: 1440, height: 1000 },
      });
      await page.addInitScript((ready) => {
        if (window.top !== window) return;
        window.addEventListener("message", (event) => {
          if (event.origin === location.origin && event.data?.type === ready)
            Reflect.set(window, "__previewReady", true);
        });
      }, PLAYGROUND_READY);
      await page.route("**/__preview-color-test", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: '<!doctype html><iframe title="Test preview" src="/preset/preview" style="width:100%;height:950px"></iframe>',
        })
      );
      await page.goto(
        `${
          process.env.RLZ_PREVIEW_URL ?? "http://localhost:3000"
        }/__preview-color-test`
      );
      await page.waitForFunction(() => Reflect.get(window, "__previewReady"));
      const state: PlaygroundState = {
        preset: structuredClone(defaultPreset),
        edits: {},
        selected: { id: "simple-overview" },
        groups: [],
        selectedGroup: "",
        dark: true,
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
      const frame = page.frameLocator('iframe[title="Test preview"]');
      for (const dark of [true, false]) {
        state.dark = dark;
        await send();
        await frame
          .getByRole("heading", { name: "Better together", exact: true })
          .waitFor();
        await page.waitForFunction(
          (dark) =>
            document
              .querySelector("iframe")!
              .contentDocument!.documentElement.classList.contains("dark") ===
            dark,
          dark
        );
        const colors = await frame.locator("body").evaluate((body) => {
          const document = body.ownerDocument;
          const bare = document.createElement("span");
          bare.textContent = "Inherited body text";
          body.append(bare);
          const title = document.querySelector<HTMLElement>(
            '[data-slot="card-title"]'
          )!;
          const label = document.querySelector<HTMLElement>(
            'label[for="demo-invite-email"]'
          )!;
          const pixels = [title, label].map((element) => {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 1;
            const context = canvas.getContext("2d")!;
            context.fillStyle = getComputedStyle(element).color;
            context.fillRect(0, 0, 1, 1);
            return context.getImageData(0, 0, 1, 1).data[0]!;
          });
          const result = {
            body: getComputedStyle(body).color,
            inherited: getComputedStyle(bare).color,
            title: pixels[0]!,
            label: pixels[1]!,
            explicitLabelColor: label.classList.contains("text-foreground"),
          };
          bare.remove();
          return result;
        });
        assert.equal(colors.inherited, colors.body);
        assert.equal(colors.explicitLabelColor, false);
        assert.ok(
          dark ? colors.title > 200 : colors.title < 80,
          `Card title should be readable in ${dark ? "dark" : "light"} mode: ${
            colors.title
          }`
        );
        assert.ok(
          dark ? colors.label > 200 : colors.label < 80,
          `Labels should inherit a readable surface color: ${colors.label}`
        );
      }
      // Explicitly customized surface colors must not be overridden by a global fix.
      for (const section of state.preset.colors) {
        for (const token of section.tokens) {
          if (token.cssVar === "--foreground") token.dark.value = "#ef4444";
          if (token.cssVar === "--card-foreground")
            token.dark.value = "#22c55e";
        }
      }
      state.dark = true;
      await send();
      await page.waitForFunction(() => {
        const document =
          window.document.querySelector("iframe")!.contentDocument!;
        return (
          getComputedStyle(
            document.querySelector('label[for="demo-invite-email"]')!
          ).color === "rgb(34, 197, 94)" &&
          getComputedStyle(document.body).color === "rgb(239, 68, 68)"
        );
      });
      for (const dark of [true, false]) {
        const mode = dark ? "dark" : "light";
        state.preset = applyPalette(
          structuredClone(defaultPreset),
          generatePalette("#ff5b61", mode)!,
          mode
        );
        state.dark = dark;
        await send();
        await page.waitForFunction((dark) => {
          const root =
            window.document.querySelector("iframe")!.contentDocument!
              .documentElement;
          return (
            root.classList.contains("dark") === dark &&
            getComputedStyle(root).getPropertyValue("--primary").trim() ===
              "#ff5b61"
          );
        }, dark);
        const outline = await frame
          .getByRole("button", { name: "View this week", exact: true })
          .evaluate((element) => {
            const style = getComputedStyle(element);
            return {
              background: style.backgroundColor,
              surface: getComputedStyle(element.closest('[data-slot="card"]')!)
                .backgroundColor,
              border: style.borderTopColor,
              width: style.borderTopWidth,
            };
          });
        assert.equal(
          outline.background,
          outline.surface,
          "Outline buttons should not look like muted filled buttons"
        );
        assert.equal(outline.width, "1px");
        const channels = outline.border.match(/\d+/g)!;
        assert.equal(
          channels[0],
          channels[1],
          "Outline borders remain neutral"
        );
        assert.equal(channels[1], channels[2]);
      }
    } finally {
      await browser.close();
    }
  }
);
