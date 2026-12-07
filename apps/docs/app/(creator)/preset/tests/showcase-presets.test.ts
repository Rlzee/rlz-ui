import assert from "node:assert/strict";
import { test } from "node:test";
import { RegistryPresetSchema } from "@rlz/registry";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { SHOWCASE_PRESETS, findShowcasePreset, showcaseCreatorHref } from "../../../../lib/showcase-presets";
import { presetVariables } from "../../../../lib/preset-variables";
import { showcaseComponentStyles, showcasePartClass } from "../../../../lib/presets/component-styles";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { readFileSync } from "node:fs";
import { Project } from "ts-morph";
import { transformPresetComponent } from "@rlz/preset-transform";
import { themeCss } from "../lib/preset-css";
import { sourcePreviewComponents } from "../lib/source-preview/catalog";
import { cossInputBase, cossInputChrome } from "../../../../lib/presets/coss/components/input";
import { cossBadgeBase, cossBadgeSizes, cossBadgeVariants } from "../../../../lib/presets/coss/components/badge";

test("coss Badge uses the requested classes, sizes, variants and defaults", () => {
  const badge = findShowcasePreset("coss")!.preset.components!.badge!;
  assert.deepEqual(badge.partClasses, { Root: cossBadgeBase });
  assert.deepEqual(badge.defaultVariants, { size: "default", variant: "default" });
  for (const [axis, values] of Object.entries({ size: cossBadgeSizes, variant: cossBadgeVariants })) {
    assert.deepEqual(badge.variants![axis], Object.entries(values).map(([value, classes]) => ({ value, classes })));
  }
});

test("homepage examples are complete, valid registry presets without mutating the default", () => {
  const original = JSON.stringify(defaultPreset);
  assert.deepEqual(SHOWCASE_PRESETS.map((item) => item.id), ["default", "coss", "atelier"]);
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
  assert.equal(new Set(SHOWCASE_PRESETS.map((item) => presetVariables(item.preset, false)["font-sans"])).size, 3);
  assert.equal(new Set(SHOWCASE_PRESETS.map((item) => item.preset.base.layout.radius)).size, 3);
});

test("the coss adaptation exports real component overrides and never invents new parts", () => {
  const preset = findShowcasePreset("coss")!.preset;
  assert.match(preset.description ?? "", /CardFrame is not included/);
  assert.match(preset.description ?? "", /https:\/\/coss.com\/ui/);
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
  // Helper coverage must not require optional components to remain in coss.
  const fixture = structuredClone(preset);
  fixture.components = showcaseComponentStyles({
    card: { Footer: "bg-muted" },
    switch: { Thumb: "size-[18px]" },
  });
  assert.match(showcasePartClass(fixture, "card", "Footer")!, /bg-muted/);
  assert.match(showcasePartClass(fixture, "switch", "Thumb")!, /size-\[18px\]/);
  assert.throws(() => showcaseComponentStyles({ card: { Frame: "rounded-xl" } }), /Unknown existing part/);
});

test("every coss component override is accepted by the actual installation transformer", () => {
  const preset = findShowcasePreset("coss")!.preset;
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

test("coss Input targets the existing single field without wrapper-only styles or new API axes", () => {
  const input = findShowcasePreset("coss")!.preset.components!.input!;
  assert.equal(input.defaultVariants, undefined);
  assert.deepEqual(Object.keys(input.partClasses!), ["Root"]);
  assert.equal(input.partClasses!.Root, `${cossInputBase} ${cossInputChrome} bg-background dark:bg-input/32`);
  assert.deepEqual(Object.keys(input.variants!), ["variant"]);
  assert.deepEqual(input.variants!.variant, []);
  assert.doesNotMatch(`${cossInputBase} ${cossInputChrome}`, /before:|has-focus|has-disabled|input-control/);
  assert.match(cossInputBase, /h-9.*sm:h-8/);
  assert.match(cossInputBase, /disabled:opacity-64/);
  assert.match(cossInputChrome, /focus-visible:ring-\[3px\]/);
  assert.match(cossInputChrome, /focus-visible:aria-invalid:border-destructive\/64/);
  assert.match(cossInputChrome, /inset-shadow-/);
});

test("Creator handoff only resolves known examples", () => {
  assert.equal(findShowcasePreset(null), undefined);
  assert.equal(findShowcasePreset("unknown"), undefined);
  assert.equal(findShowcasePreset("bloom"), undefined);
  assert.equal(findShowcasePreset("studio"), undefined);
  assert.equal(findShowcasePreset("atelier")?.preset.name, "Atelier");
  assert.equal(showcaseCreatorHref("atelier"), "/preset/create?preset=atelier");
  assert.equal(showcaseCreatorHref("default"), "/preset/create");
  assert.deepEqual(findShowcasePreset("default")!.preset, defaultPreset);
});

test("coss CSS preserves exact semantic references, mixes and alpha instead of approximated hex", () => {
  const preset = findShowcasePreset("coss")!.preset;
  const tokens = new Map(preset.colors.flatMap((section) => section.tokens.map((token) => [token.cssVar, token] as const)));
  assert.equal(tokens.get("--foreground")?.light.value, "var(--color-neutral-800)");
  assert.equal(tokens.get("--background")?.light.value, tokens.get("--sidebar")?.light.value);
  assert.equal(tokens.get("--background")?.dark.value, tokens.get("--sidebar")?.dark.value);
  assert.equal(tokens.get("--card")?.dark.value, "color-mix(in srgb, var(--background) 98%, var(--color-white))");
  assert.equal(tokens.get("--border")?.dark.value, "color-mix(in srgb, var(--color-white) 6%, transparent)");
  assert.equal(tokens.get("--sidebar-border")?.dark.value, "color-mix(in srgb, var(--color-white) 5%, transparent)");
  assert.equal(tokens.get("--sidebar-background")?.light.value, "var(--sidebar)");
  assert.equal(tokens.get("--destructive")?.light.value, "var(--color-red-500)");
  assert.equal(tokens.get("--success")?.light.value, "var(--color-emerald-500)");
  assert.equal(tokens.get("--info")?.light.value, "var(--color-blue-500)");
  assert.equal(tokens.get("--warning")?.light.value, "var(--color-amber-500)");
  for (const name of ["--info-foreground", "--success-foreground", "--warning-foreground", "--sidebar-foreground", "--sidebar-primary", "--sidebar-accent", "--sidebar-ring"]) {
    assert.ok(tokens.has(name), `${name} is not silently inherited from rlz-ui`);
  }
  const css = themeCss(preset);
  for (const token of tokens.values()) {
    assert.ok(css.includes(`${token.cssVar}: ${token.light.value};`));
    assert.ok(css.includes(`${token.cssVar}: ${token.dark.value};`));
  }
  assert.ok(!css.includes("--alpha("), "Exports and inline previews use browser-native CSS");
});
