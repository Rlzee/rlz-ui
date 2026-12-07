import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import { findShowcasePreset } from "../../../../lib/showcase-presets";
import { compileSourcePreview } from "../lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "../lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";
import { themeCss } from "../lib/preset-css";
import { GET } from "../preview/styles/route";

test("coss Input preserves its responsive appearance and group composition without a span", { timeout: 120_000 }, async () => {
  const preset = findShowcasePreset("coss")!.preset;
  const fixtures = [];
  for (const slug of ["input", "input-group"]) {
    const bundle = await compileSourcePreview(slug, preset.components!);
    const loaded = new SourcePreviewRuntime().load(bundle, sourcePreviewExternals(bundle));
    fixtures.push(`<section data-fixture="${slug}">${renderToStaticMarkup(React.createElement(loaded.preview))}</section>`);
  }
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  try {
    const page = await browser.newPage();
    await page.setContent(fixtures.join("\n"));
    const candidates = await page.locator("[class]").evaluateAll((elements) =>
      [...new Set(elements.flatMap((element) => [...element.classList]))]
    );
    const sources = await (await GET()).json();
    const { compile } = await import("tailwindcss");
    const compiler = await compile(`@import "@rlz/ui/globals.css";\n@theme { --font-heading: sans-serif; }\n${themeCss(preset)}`, {
      async loadStylesheet(id) {
        assert.ok(Object.hasOwn(sources, id), id);
        return { path: id, content: sources[id], base: "/" };
      },
    });
    await page.addStyleTag({ content: compiler.build(candidates) + "\n* { transition: none !important; }" });
    assert.equal(await page.locator('[data-slot="input-control"]').count(), 0);
    for (const width of [400, 1000]) {
      await page.setViewportSize({ width, height: 800 });
      for (const dark of [false, true]) {
        await page.evaluate((value) => document.documentElement.classList.toggle("dark", value), dark);
        for (const field of await page.locator('[data-slot="input-group"] :is(input,textarea)').all()) {
          assert.equal(await field.evaluate((element) => getComputedStyle(element).backgroundColor),
            "rgba(0, 0, 0, 0)", `transparent grouped control (dark=${dark})`);
          const insetShadow = await field.evaluate((element) =>
            getComputedStyle(element).getPropertyValue("--tw-inset-shadow").trim()
          );
          assert.equal(insetShadow, "0 0 #0000", `no inner control bevel (dark=${dark})`);
        }
        for (const slug of ["input", "input-group"]) {
          const field = page.locator(`[data-fixture="${slug}"] input[data-slot="input"]`).first();
          await field.focus();
          await field.evaluate((element) => element.setAttribute("aria-invalid", "true"));
          const focused = await field.evaluate((element) => {
            const group = element.closest('[data-slot="input-group"]');
            const target = group || element;
            return {
              height: target.getBoundingClientRect().height,
              border: getComputedStyle(element).borderTopWidth,
              shadow: getComputedStyle(element).boxShadow,
              background: getComputedStyle(element).backgroundColor,
              padding: getComputedStyle(element).paddingLeft,
            };
          });
          assert.equal(focused.height, width < 640 ? 36 : 32, `${slug} responsive height`);
          if (slug === "input") {
            assert.equal(focused.border, "1px");
            assert.equal(focused.padding, "11px");
            assert.match(focused.shadow, /0px 0px 0px 3px/);
           } else {
            assert.equal(focused.background, "rgba(0, 0, 0, 0)", `InputGroup transparent inner background (dark=${dark})`);
            assert.equal(focused.border, "0px");
            assert.doesNotMatch(focused.shadow, /0px 0px 0px [1-9]\d*px/, "InputGroup suppresses the inner ring");
          }
          await field.evaluate((element) => { (element as HTMLInputElement).disabled = true; });
          const opacity = await field.evaluate((element) =>
            getComputedStyle(element.closest('[data-slot="input-group"]') || element).opacity
          );
          assert.equal(opacity, slug === "input" ? "0.64" : "0.5", `${slug} disabled opacity`);
          await field.evaluate((element) => {
            (element as HTMLInputElement).disabled = false;
            element.removeAttribute("aria-invalid");
          });
        }
      }
    }
  } finally {
    await browser.close();
  }
});
