import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import { Card } from "@rlzee/ui/components/ui/card";
import { Alert } from "@rlzee/ui/components/ui/alert";
import { Empty } from "@rlzee/ui/components/ui/empty";
import { GET } from "../preview/styles/route";

test(
  "installed Next and Vite CSS apply heading fonts without Creator-only rules",
  { timeout: 120_000 },
  async () => {
    const previousReact = Reflect.get(globalThis, "React");
    Reflect.set(globalThis, "React", React);
    const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
    const browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
        (process.platform === "win32" && existsSync(edge) ? edge : undefined),
    });
    try {
      const markup = renderToStaticMarkup(
        React.createElement(
          React.Fragment,
          null,
          React.createElement("h1", { id: "heading" }, "Page heading"),
          React.createElement(Card.Title, { id: "card" }, "Card title"),
          React.createElement(
            Card.Title,
            { id: "overridden", className: "font-sans" },
            "Custom family"
          ),
          React.createElement(Alert.Title, { id: "alert" }, "Alert title"),
          React.createElement(Empty.Title, { id: "empty" }, "Empty title"),
          React.createElement("p", { id: "body" }, "Body text"),
          React.createElement("code", { id: "code" }, "Code")
        )
      );
      const sources = await (await GET()).json();
      const { compile } = await import("tailwindcss");
      for (const framework of ["next", "vite"]) {
        const page = await browser.newPage();
        await page.setContent(markup);
        const candidates = await page
          .locator("[class]")
          .evaluateAll((elements) => [
            ...new Set(elements.flatMap((element) => [...element.classList])),
          ]);
        let input = '@import "@rlzee/ui/globals.css";';
        if (framework === "vite") {
          input = (
            await readFile(
              new URL(
                "../../../../../../packages/ui/src/styles/globals.vite.css",
                import.meta.url
              ),
              "utf8"
            )
          )
            .replace(
              '--font-sans: "Font Name"',
              "--font-sans: Arial, sans-serif"
            )
            .replace(
              '--font-heading: "Font Name"',
              "--font-heading: Georgia, serif"
            )
            .replace('--font-mono: "Font Name"', "--font-mono: monospace");
        }
        const compiler = await compile(input, {
          async loadStylesheet(name) {
            return { path: name, content: sources[name], base: "/" };
          },
        });
        await page.addStyleTag({ content: compiler.build(candidates) });
        await page.evaluate(() => {
          document.documentElement.style.setProperty(
            "--font-sans",
            "Arial, sans-serif"
          );
          document.documentElement.style.setProperty(
            "--font-heading",
            "Georgia, serif"
          );
          document.documentElement.style.setProperty(
            "--font-mono",
            "monospace"
          );
        });
        for (const id of ["heading", "card", "alert", "empty"]) {
          assert.match(
            await page
              .locator(`#${id}`)
              .evaluate((element) => getComputedStyle(element).fontFamily),
            /Georgia/,
            `${framework}: ${id}`
          );
        }
        for (const id of ["body", "overridden"]) {
          assert.match(
            await page
              .locator(`#${id}`)
              .evaluate((element) => getComputedStyle(element).fontFamily),
            /Arial/,
            `${framework}: ${id}`
          );
        }
        assert.match(
          await page
            .locator("#code")
            .evaluate((element) => getComputedStyle(element).fontFamily),
          /monospace/
        );
        if (framework === "next") {
          await page.evaluate(() =>
            document.documentElement.style.removeProperty("--font-heading")
          );
          assert.match(
            await page
              .locator("#card")
              .evaluate((element) => getComputedStyle(element).fontFamily),
            /Arial/,
            "Unset heading falls back to body font"
          );
        }
        await page.close();
      }
    } finally {
      Reflect.set(globalThis, "React", previousReact);
      await browser.close();
    }
  }
);
