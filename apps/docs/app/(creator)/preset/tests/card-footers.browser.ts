import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import { findShowcasePreset } from "../../../../lib/showcase-presets";
import { themeCss } from "@creator/core/lib/preset-css";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";
import { GET } from "../preview/styles/route";

// Full-width footers sit flush; inset and unfilled footers retain their intended spacing.
const fixtures = [
  { id: "default", top: 16, bottom: 16, withoutFooter: 16, gap: 16 },
  { id: "grey", top: 16, bottom: 0, withoutFooter: 16, gap: 0 },
  { id: "atelier", top: 16, bottom: 0, withoutFooter: 16, gap: 0 },
  { id: "bloom", top: 28, bottom: 28, withoutFooter: 28, gap: 12 },
  { id: "terminal", top: 0, bottom: 20, withoutFooter: 20, gap: 20 },
  { id: "neuro", top: 20, bottom: 20, withoutFooter: 20, gap: 0 },
];

for (const fixture of fixtures) {
test(`${fixture.id} cards preserve their intended footer spacing`, { timeout: 120_000 }, async () => {
  const preset = findShowcasePreset(fixture.id)!.preset;
  const bundle = await compileSourcePreview("card", preset.components ?? {});
  const loaded = new SourcePreviewRuntime().load(bundle, sourcePreviewExternals(bundle));
  const markup = renderToStaticMarkup(React.createElement(loaded.preview));
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  try {
    const page = await browser.newPage();
    await page.setContent(markup);
    const candidates = await page.locator("[class]").evaluateAll((elements) =>
      [...new Set(elements.flatMap((element) => [...element.classList]))]
    );
    const sources = await (await GET()).json();
    const { compile } = await import("tailwindcss");
    const compiler = await compile(`@import "@rlzee/ui/globals.css";\n@theme { --font-heading: sans-serif; }\n${themeCss(preset)}`, {
      async loadStylesheet(name) {
        return { path: name, content: sources[name], base: "/" };
      },
    });
    await page.addStyleTag({ content: compiler.build(candidates) });
    for (const dark of [false, true]) {
      await page.evaluate((value) => document.documentElement.classList.toggle("dark", value), dark);
      const card = page.locator('[data-slot="card"]').first();
      const measurements = await card.evaluate((element) => {
        const footer = element.querySelector<HTMLElement>(':scope > [data-slot="card-footer"]')!;
        const style = getComputedStyle(element);
        const top = parseFloat(style.paddingTop);
        const bottom = parseFloat(style.paddingBottom);
        const gap = element.getBoundingClientRect().bottom
          - parseFloat(style.borderBottomWidth) - footer.getBoundingClientRect().bottom;
        const footerBottomPadding = parseFloat(getComputedStyle(footer).paddingBottom);
        footer.remove();
        const withoutFooter = parseFloat(getComputedStyle(element).paddingBottom);
        const nestedFooter = document.createElement("div");
        nestedFooter.dataset.slot = "card-footer";
        element.querySelector('[data-slot="card-body"]')!.append(nestedFooter);
        const withNestedFooter = parseFloat(getComputedStyle(element).paddingBottom);
        nestedFooter.remove();
        element.append(footer);
        return { top, bottom, gap, footerBottomPadding, withoutFooter, withNestedFooter };
      });
      assert.equal(measurements.top, fixture.top);
      assert.equal(measurements.bottom, fixture.bottom);
      assert.ok(Math.abs(measurements.gap - fixture.gap) < 1, `${fixture.id} footer gap (dark=${dark}): ${measurements.gap}`);
      assert.equal(measurements.withoutFooter, fixture.withoutFooter);
      assert.equal(measurements.withNestedFooter, fixture.withoutFooter);
      if (fixture.id === "grey" || fixture.id === "atelier") {
        assert.equal(measurements.footerBottomPadding, 16);
      }
    }
  } finally {
    await browser.close();
  }
});
}
