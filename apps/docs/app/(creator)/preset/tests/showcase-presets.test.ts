import assert from "node:assert/strict";
import { test } from "node:test";
import { RegistryPresetSchema } from "@rlzee/registry";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { SHOWCASE_PRESETS, findShowcasePreset, showcaseCreatorHref } from "../../../../lib/showcase-presets";
import { presetVariables } from "../../../../lib/preset-variables";
import { showcaseComponentStyles, showcasePartClass } from "../../../../lib/presets/component-styles";
import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import { readFileSync, readdirSync } from "node:fs";
import { Project } from "ts-morph";
import { transformPresetComponent } from "@rlzee/preset-transform";
import { themeCss } from "@creator/core/lib/preset-css";
import { sourcePreviewComponents } from "@creator/features/live-preview/lib/source-preview/catalog";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";
import { bloomButtonSizes, bloomButtonVariants } from "../../../../lib/presets/bloom/button";

test("default dark text colors match the library's global CSS", () => {
  const css = readFileSync(new URL("../../../../../../packages/ui/src/styles/globals.css", import.meta.url), "utf8");
  const dark = css.match(/\.dark\s*\{([\s\S]*?)\}/)![1]!;
  const tokens = defaultPreset.colors.flatMap((section) => section.tokens);
  for (const cssVar of ["--foreground", "--card-foreground", "--popover-foreground"]) {
    const expected = dark.match(new RegExp(`${cssVar}:\\s*([^;]+);`))![1]!.trim();
    assert.equal(tokens.find((token) => token.cssVar === cssVar)!.dark.value, expected, cssVar);
  }
});

test("homepage examples are complete, valid registry presets without mutating the default", () => {
  const original = JSON.stringify(defaultPreset);
  assert.deepEqual(SHOWCASE_PRESETS.map((item) => item.id), ["default", "grey", "bloom", "atelier", "terminal", "neuro"]);
  for (const item of SHOWCASE_PRESETS) {
    assert.equal(RegistryPresetSchema.safeParse(item.preset).success, true, item.label);
    assert.notEqual(item.preset, defaultPreset);
    assert.notEqual(item.preset.colors, defaultPreset.colors);
    for (const dark of [false, true]) {
      const variables = presetVariables(item.preset, dark);
      assert.ok(variables.background);
      assert.ok(variables.primary);
      assert.ok(variables["font-sans"]);
      assert.equal(variables.radius, `${item.preset.base.layout.radius}rem`);
    }
  }
  assert.equal(JSON.stringify(defaultPreset), original);
  assert.equal(new Set(SHOWCASE_PRESETS.map((item) => presetVariables(item.preset, false)["font-sans"])).size, 6);
  assert.equal(new Set(SHOWCASE_PRESETS.map((item) => item.preset.base.layout.radius)).size, 4);
});

function relativeLuminance(hex: string) {
  const [r, g, b] = hex.slice(1).match(/../g)!.map((value) => {
    const channel = parseInt(value, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return r! * 0.2126 + g! * 0.7152 + b! * 0.0722;
}

test("expressive showcase presets keep muted for icons instead of surfaces", () => {
  for (const id of ["bloom", "neuro", "terminal"]) {
    const preset = findShowcasePreset(id)!.preset;
    for (const dark of [false, true]) {
      const variables = presetVariables(preset, dark);
      for (const surface of ["background", "card", "accent"]) {
        const foreground = relativeLuminance(variables.muted!);
        const background = relativeLuminance(variables[surface]!);
        const contrast = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
        assert.ok(contrast >= 4.5, `${id} ${dark ? "dark" : "light"} muted on ${surface}: ${contrast}`);
      }
    }
    const directory = new URL(`../../../../lib/presets/${id}/`, import.meta.url);
    const source = readdirSync(directory).map((file) => readFileSync(new URL(file, directory), "utf8")).join("\n");
    assert.doesNotMatch(source, /bg-muted(?!-)/, `${id} must not paint muted as a surface`);
  }
});

test("preview respects explicit Button variants instead of applying Primary to every button", () => {
  const preset = structuredClone(findShowcasePreset("grey")!.preset);
  preset.components = { button: { variants: { variant: [
    { value: "primary", classes: "bg-primary bg-linear-to-br from-primary to-primary/60" },
    { value: "secondary", classes: "bg-accent" },
  ] } } };
  assert.match(showcasePartClass(preset, "button")!, /bg-linear-to-br/);
  assert.equal(showcasePartClass(preset, "button", "Root", { variant: "secondary" }), "bg-accent");
  for (const variant of ["outline", "ghost", "link", "destructive"]) {
    assert.doesNotMatch(showcasePartClass(preset, "button", "Root", { variant }) ?? "", /bg-primary|bg-linear-to-br/);
  }
});

test("Grey exports real component overrides and never invents new parts", () => {
  const preset = findShowcasePreset("grey")!.preset;
  const roundTrip = RegistryPresetSchema.parse(JSON.parse(JSON.stringify(preset)));
  assert.deepEqual(roundTrip.components, preset.components);
  for (const [component, customization] of Object.entries(preset.components!)) {
    const existingParts = partsOf(component);
    for (const name of [...Object.keys(customization.partClasses ?? {}), ...Object.keys(customization.baseClasses ?? {})]) {
      assert.ok(existingParts.some((part) => part.name === name), `${component}.${name} is already editable in the Creator`);
    }
  }
  assert.equal(preset.components?.card?.partClasses?.Frame, undefined);
  assert.match(showcasePartClass(preset, "button")!, /shadow-/);
  // Helper coverage must not require optional components to remain in the preset.
  const fixture = structuredClone(preset);
  fixture.components = showcaseComponentStyles({
    card: { Footer: "bg-muted" },
    switch: { Thumb: "size-[18px]" },
  });
  assert.match(showcasePartClass(fixture, "card", "Footer")!, /bg-muted/);
  assert.match(showcasePartClass(fixture, "switch", "Thumb")!, /size-\[18px\]/);
  assert.throws(() => showcaseComponentStyles({ card: { Frame: "rounded-xl" } }), /Unknown existing part/);
});

test("every Atelier component override is accepted by the actual installation transformer", () => {
  const preset = findShowcasePreset("atelier")!.preset;
  const project = new Project({ useInMemoryFileSystem: true });
  for (const [id, customization] of Object.entries(preset.components!)) {
    const source = project.createSourceFile(`${id}.tsx`, readFileSync(
      new URL(`../../../../../../packages/ui/src/${sourcePreviewComponents[id]!.path}`, import.meta.url), "utf8"
    ));
    const result = transformPresetComponent(source, id, customization);
    assert.deepEqual(result.parts, [], `${id}: no unsupported part overrides`);
    assert.deepEqual(result.variants, [], `${id}: no unsupported variant overrides`);
    for (const classes of [...Object.values(customization.partClasses ?? {}), ...Object.values(customization.baseClasses ?? {})]) {
      if (classes) assert.ok(source.getFullText().includes(JSON.stringify(classes)), `${id}: exported classes reach the installed source`);
    }
  }
});

test("Creator handoff only resolves known examples", () => {
  assert.equal(findShowcasePreset(null), undefined);
  assert.equal(findShowcasePreset("unknown"), undefined);
  assert.equal(findShowcasePreset("bloom")?.preset.name, "Bloom");
  assert.equal(showcaseCreatorHref("bloom"), "/preset/create?preset=bloom");
  assert.equal(findShowcasePreset("studio"), undefined);
  assert.equal(findShowcasePreset("atelier")?.preset.name, "Atelier");
  assert.equal(showcaseCreatorHref("atelier"), "/preset/create?preset=atelier");
  assert.equal(findShowcasePreset("grey")?.preset.name, "Grey");
  assert.equal(showcaseCreatorHref("grey"), "/preset/create?preset=grey");
  assert.equal(showcaseCreatorHref("default"), "/preset/create");
  assert.deepEqual(findShowcasePreset("default")!.preset, defaultPreset);
});

test("Grey has neutral surfaces, square controls and installable component overrides", () => {
  const preset = findShowcasePreset("grey")!.preset;
  assert.equal(preset.base.layout.radius, 0);
  assert.equal(preset.base.shadows?.opacity, 0);
  const dark = presetVariables(preset, true);
  assert.equal(dark.background, "#111111");
  assert.equal(dark.primary, "#fafafa");
  assert.equal(dark["primary-foreground"], "#111111");
  assert.equal(dark["card-foreground"], dark.foreground);
  for (const [component, parts] of Object.entries({
    switch: ["Root", "Thumb"],
    slider: ["Track", "Indicator", "Thumb"],
  })) {
    for (const part of parts) {
      const classes = preset.components?.[component]?.partClasses?.[part];
      assert.match(classes!, /rounded-none/, `${component}.${part}`);
      assert.doesNotMatch(classes!, /rounded-full/, `${component}.${part}`);
    }
  }
  for (const isDark of [false, true]) {
    const variables = presetVariables(preset, isDark);
    for (const name of ["background", "foreground", "primary", "secondary", "accent", "card", "popover", "muted", "muted-foreground", "border", "input", "ring", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]) {
      assert.match(variables[name]!, /^#([0-9a-f]{2})\1\1$/i, name);
    }
  }
  const project = new Project({ useInMemoryFileSystem: true });
  for (const [id, customization] of Object.entries(preset.components!)) {
    const source = project.createSourceFile(`${id}.tsx`, readFileSync(
      new URL(`../../../../../../packages/ui/src/${sourcePreviewComponents[id]!.path}`, import.meta.url), "utf8"
    ));
    const result = transformPresetComponent(source, id, customization);
    assert.deepEqual(result.parts, [], id);
    assert.deepEqual(result.variants, [], id);
    for (const classes of Object.values(customization.partClasses ?? {})) {
      assert.ok(source.getFullText().includes(JSON.stringify(classes)), id);
    }
  }
});

test("Grey CSS exports all light and dark color tokens", () => {
  const preset = findShowcasePreset("grey")!.preset;
  const tokens = new Map(preset.colors.flatMap((section) => section.tokens.map((token) => [token.cssVar, token] as const)));
  const css = themeCss(preset);
  for (const token of tokens.values()) {
    assert.ok(css.includes(`${token.cssVar}: ${token.light.value};`));
    assert.ok(css.includes(`${token.cssVar}: ${token.dark.value};`));
  }
  assert.ok(!css.includes("--alpha("), "Exports and inline previews use browser-native CSS");
});

test("Bloom exports installable rounded parts and renders its pill-shaped controls", async () => {
  const preset = findShowcasePreset("bloom")!.preset;
  assert.equal(preset.base.layout.radius, 1.5);
  assert.ok(preset.base.shadows!.blur > 0);
  assert.equal(presetVariables(preset, false).background, "#f5f0ff");
  assert.equal(presetVariables(preset, true).background, "#191423");
  const project = new Project({ useInMemoryFileSystem: true });
  for (const [id, customization] of Object.entries(preset.components!)) {
    const source = project.createSourceFile(`${id}.tsx`, readFileSync(
      new URL(`../../../../../../packages/ui/src/${sourcePreviewComponents[id]!.path}`, import.meta.url), "utf8"
    ));
    const result = transformPresetComponent(source, id, customization);
    assert.deepEqual(result.parts, [], id);
    assert.deepEqual(result.variants, [], id);
    for (const classes of Object.values(customization.partClasses ?? {})) {
      assert.ok(source.getFullText().includes(JSON.stringify(classes)), id);
    }
    for (const values of Object.values(customization.variants ?? {})) {
      for (const option of values) {
        if (option.classes) {
          assert.ok(source.getFullText().includes(JSON.stringify(option.classes)), `${id}.${option.value}`);
        }
      }
    }
  }
  for (const [id, slot, radius] of [
    ["button", "button", "rounded-full"],
    ["card", "card", "rounded-[2rem]"],
    ["input", "input", "rounded-full"],
    ["switch", "switch", "h-7"],
    ["slider", "slider-thumb", "size-6"],
    ["checkbox", "checkbox", "size-6"],
  ]) {
    const bundle = await compileSourcePreview(id!, preset.components!);
    assert.deepEqual(bundle.warnings, [], id);
    const loaded = new SourcePreviewRuntime().load(bundle, sourcePreviewExternals(bundle));
    const markup = renderToStaticMarkup(React.createElement(loaded.preview));
    const element = markup.match(new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`))?.[0];
    assert.ok(element?.includes(radius!), `${id}: ${radius}`);
  }
});

test("Bloom Button exports a complete size scale and distinct tactile variants", async () => {
  const preset = findShowcasePreset("bloom")!.preset;
  assert.deepEqual(preset.components!.button!.defaultVariants, { size: "md", variant: "primary" });
  assert.match(bloomButtonSizes.md, /h-12/);
  assert.match(bloomButtonVariants.primary, /shadow-\[/);
  assert.doesNotMatch(bloomButtonVariants.ghost, /shadow-\[/);
  assert.match(preset.components!.switch!.partClasses!.Thumb!, /rtl:data-checked:-translate-x-5/);
  const bundle = await compileSourcePreview("button", preset.components!);
  assert.deepEqual(bundle.warnings, []);
  const loaded = new SourcePreviewRuntime().load(bundle, sourcePreviewExternals(bundle));
  for (const [axis, values] of Object.entries({ size: bloomButtonSizes, variant: bloomButtonVariants })) {
    for (const [value, classes] of Object.entries(values)) {
      const scenario = loaded.scenarios.find(({ id }) => id === `variant-${axis}-${value}`);
      assert.ok(scenario?.Component, `${axis}.${value}`);
      const markup = renderToStaticMarkup(React.createElement(scenario.Component))
        .replaceAll("&amp;", "&")
        .replaceAll("&gt;", ">")
        .replaceAll("&#x27;", "'");
      for (const token of classes.split(" ")) {
        assert.ok(markup.includes(token), `${axis}.${value}: ${token}`);
      }
    }
  }
});
