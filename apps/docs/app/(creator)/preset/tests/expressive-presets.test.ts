import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Project } from "ts-morph";
import { transformPresetComponent } from "@rlzee/preset-transform";
import { findShowcasePreset, showcaseCreatorHref } from "../../../../lib/showcase-presets";
import { presetVariables } from "../../../../lib/preset-variables";
import { themeCss, themeUtilitiesCss } from "@creator/core/lib/preset-css";
import { compilePlaygroundCss, playgroundCandidates } from "@creator/features/live-preview/lib/playground-tailwind";
import { sourcePreviewComponents } from "@creator/features/live-preview/lib/source-preview/catalog";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";
import { GET } from "../preview/styles/route";

function luminance(hex: string) {
  const [r, g, b] = hex.slice(1).match(/../g)!.map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
}

const previewFixtures: Record<string, string[][]> = {
  terminal: [
    ["button", "button", "rounded-none"],
    ["card", "card", "dark:bg-[repeating-linear-gradient"],
    ["input", "input", "font-mono"],
    ["switch", "switch-thumb", "rounded-none"],
    ["progress", "progress-indicator", "bg-[repeating-linear-gradient"],
  ],
  neuro: [
    ["button", "button", "shadow-[3px_3px_0_#101010]"],
    ["card", "card", "shadow-[4px_4px_0_#101010]"],
    ["input", "input", "border-2"],
    ["switch", "switch", "bg-chart-4"],
    ["slider", "slider-thumb", "rounded-sm"],
  ],
};

for (const id of Object.keys(previewFixtures)) {
  test(`${id} exports valid parts, variants and readable light/dark colors`, () => {
    const preset = findShowcasePreset(id)!.preset;
    assert.equal(showcaseCreatorHref(id), `/preset/create?preset=${id}`);
    for (const dark of [false, true]) {
      const variables = presetVariables(preset, dark);
      for (const [background, foreground] of [
        ["background", "foreground"],
        ["card", "card-foreground"],
        ["popover", "popover-foreground"],
        ["primary", "primary-foreground"],
        ["secondary", "secondary-foreground"],
        ["background", "muted-foreground"],
      ]) {
        const a = luminance(variables[background!]!);
        const b = luminance(variables[foreground!]!);
        const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        assert.ok(contrast >= 4.5, `${id} ${dark ? "dark" : "light"} ${foreground}: ${contrast}`);
      }
    }
    const css = themeCss(preset);
    for (const section of preset.colors) {
      for (const token of section.tokens) {
        assert.ok(css.includes(`${token.cssVar}: ${token.light.value};`));
        assert.ok(css.includes(`${token.cssVar}: ${token.dark.value};`));
      }
    }
    const project = new Project({ useInMemoryFileSystem: true });
    for (const [component, customization] of Object.entries(preset.components!)) {
      const source = project.createSourceFile(`${component}.tsx`, readFileSync(
        new URL(`../../../../../../packages/ui/src/${sourcePreviewComponents[component]!.path}`, import.meta.url), "utf8"
      ));
      const result = transformPresetComponent(source, component, customization);
      assert.deepEqual(result.parts, [], component);
      assert.deepEqual(result.variants, [], component);
      const classes = [
        ...Object.values(customization.partClasses ?? {}),
        ...Object.values(customization.variants ?? {}).flatMap((values) => values.map((value) => value.classes)),
      ];
      for (const value of classes) {
        if (value) assert.ok(source.getFullText().includes(JSON.stringify(value)), `${component}: ${value}`);
      }
    }
  });

  test(`${id} renders its distinctive controls in the actual preview runtime`, async () => {
    const preset = findShowcasePreset(id)!.preset;
    const fixtures = previewFixtures[id]!;
    for (const [component, slot, expected] of fixtures) {
      const bundle = await compileSourcePreview(component!, preset.components!);
      assert.deepEqual(bundle.warnings, [], component);
      const loaded = new SourcePreviewRuntime().load(bundle, sourcePreviewExternals(bundle));
      const markup = renderToStaticMarkup(React.createElement(loaded.preview));
      const element = markup.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0];
      assert.ok(element?.includes(expected!), `${id} ${component}: ${expected}`);
    }
  });

  test(`${id} generates working Tailwind CSS for its custom effects`, async () => {
    const preset = findShowcasePreset(id)!.preset;
    const sources = await (await GET()).json();
    const css = await compilePlaygroundCss(
      sources,
      themeUtilitiesCss(preset),
      playgroundCandidates(preset.components!)
    );
    if (id === "terminal") {
      assert.match(css, /repeating-linear-gradient/);
      assert.match(css, /text-shadow: 0 0 10px var\(--primary\)/);
    } else {
      assert.match(css, /4px 4px 0/);
      assert.match(css, /border-width: 2px/);
    }
  });
}
