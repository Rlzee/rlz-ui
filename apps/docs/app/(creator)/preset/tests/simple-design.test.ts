import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { RegistryPresetSchema } from "@rlz/registry";
import {
  STYLE_RECIPES,
  ELEVATION_STYLES,
  applyVisualStyle,
  globalStyleMembers,
  borderStyleMembers,
} from "@creator/features/foundations/lib/style-recipes";
import { SIMPLE_TARGETS, applySimpleProperty } from "@creator/features/components/lib/simple-properties";
import {
  generatePalette,
  applyPalette,
  contrastRatio,
  hexRgb,
} from "@creator/features/colors/lib/palette";
import {
  applyVisualStyleAtom,
} from "@creator/features/foundations/state/design-actions";
import { generateSimplePaletteAtom } from "@creator/features/colors/state/palette-actions";
import { resetPresetAtom } from "@creator/core/state/preset-builder";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import {
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  creatorHistoryEntriesAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";
import {
  compilePlaygroundCss,
  playgroundCandidates,
} from "@creator/features/live-preview/lib/playground-tailwind";
import { themeUtilitiesCss } from "@creator/core/lib/preset-css";
import { GET } from "../preview/styles/route";

test("recipes apply to selected parts, retain layout, variants and interaction states", () => {
  const members = [SIMPLE_TARGETS[0]!];
  const edits = {
    button: {
      partClasses: {
        Root: "px-[17px] gap-3 hover:scale-105 focus-visible:ring-4",
      },
      variants: { size: [{ value: "lg", classes: "h-12" }] },
    },
    card: { partClasses: { Root: "p-8" } },
  };
  for (const recipe of STYLE_RECIPES) {
    const next = applyVisualStyle(edits, members, {
      kind: "recipe",
      id: recipe.id,
    });
    assert.match(next.button!.partClasses!.Root!, /px-\[17px\]/);
    assert.match(
      next.button!.partClasses!.Root!,
      /hover:scale-105 focus-visible:ring-4/
    );
    assert.deepEqual(next.button!.variants, edits.button.variants);
    assert.deepEqual(next.card, edits.card);
    assert.equal(
      RegistryPresetSchema.safeParse({ ...defaultPreset, components: next })
        .success,
      true
    );
  }
  const terminal = applyVisualStyle(edits, members, {
    kind: "recipe",
    id: "terminal",
  });
  const gradient = applyVisualStyle(terminal, members, {
    kind: "recipe",
    id: "gradient",
  });
  const outline = applyVisualStyle(gradient, members, {
    kind: "recipe",
    id: "outline",
  });
  assert.doesNotMatch(
    outline.button!.partClasses!.Root!,
    /\buppercase\b|font-mono|bg-linear-to-br/
  );
  assert.match(outline.button!.partClasses!.Root!, /normal-case/);
  assert.equal(
    applyVisualStyle(edits, members, { kind: "recipe", id: "unknown" }),
    edits
  );
});

test("global borders preserve inputs, outline buttons and all other controls", () => {
  const initial = applyVisualStyle({}, globalStyleMembers(), {
    kind: "border",
    id: "subtle",
  });
  const surfaces = applyVisualStyle(initial, borderStyleMembers(), {
    kind: "border",
    id: "none",
  });
  for (const { component } of SIMPLE_TARGETS.filter(
    ({ kind }) => kind !== "surface"
  ))
    assert.deepEqual(surfaces[component], initial[component]);
  assert.deepEqual(surfaces.button, initial.button);
  assert.match(surfaces.card!.partClasses!.Root!, /border-0/);
  const restored = applyVisualStyle(surfaces, borderStyleMembers(), {
    kind: "border",
    id: "defined",
  });
  assert.match(restored.card!.partClasses!.Root!, /border-2/);
  assert.deepEqual(restored.input, initial.input);
  const focused = {
    input: {
      partClasses: { Root: "border focus-visible:ring-4 hover:border-primary" },
    },
  };
  const next = applyVisualStyle(focused, borderStyleMembers(), {
    kind: "border",
    id: "none",
  });
  assert.match(next.input!.partClasses!.Root!, /focus-visible:ring-4/);
  assert.match(next.input!.partClasses!.Root!, /hover:border-primary/);
  assert.deepEqual(next.input, focused.input);
});

test("dimensions reject incompatible selections and expanded families use registry parts", () => {
  assert.ok(SIMPLE_TARGETS.length >= 20);
  const members = SIMPLE_TARGETS.filter(({ component }) =>
    ["button", "dialog"].includes(component)
  );
  const edits = {};
  assert.equal(applySimpleProperty(edits, members, "w", "full"), edits);
  assert.notDeepEqual(
    applySimpleProperty(edits, [SIMPLE_TARGETS[0]!], "w", "full"),
    edits
  );
});

test("palette generation produces readable colors and preserves unrelated tokens", () => {
  assert.equal(contrastRatio("#000000", "#ffffff"), 21);
  assert.equal(contrastRatio("invalid", "#ffffff"), undefined);
  for (const accent of [
    "#8b5cf6",
    "#777777",
    "#ffffff",
    "#000000",
    "#00ff00",
    "#2563eb",
  ]) {
    for (const mode of ["light", "dark"] as const) {
      const palette = generatePalette(accent, mode)!;
      assert.equal(
        palette["--secondary"],
        palette["--card"],
        "Outline buttons should share the surface background"
      );
      assert.notEqual(palette["--secondary"], palette["--muted"]);
      assert.ok(
        contrastRatio(palette["--border"], palette["--secondary"])! >
          contrastRatio(palette["--border"], palette["--muted"])!,
        "Outline borders should stand out more than on a filled muted background"
      );
      const ring = hexRgb(palette["--ring"])!;
      const border = hexRgb(palette["--border"])!;
      assert.equal(
        border[0],
        border[1],
        "Borders should stay gray, not accent-colored"
      );
      assert.equal(border[1], border[2]);
      assert.equal(
        ring[0],
        ring[1],
        "Rings should remain neutral, not accent-colored"
      );
      assert.equal(ring[1], ring[2]);
      assert.notEqual(palette["--ring"], palette["--primary"]);
      assert.ok(
        contrastRatio(palette["--foreground"], palette["--background"])! >= 4.5
      );
      assert.ok(
        contrastRatio(palette["--card-foreground"], palette["--card"])! >= 4.5
      );
      assert.ok(
        contrastRatio(palette["--primary-foreground"], palette["--primary"])! >=
          4.5
      );
      const changed = applyPalette(defaultPreset, palette, mode);
      assert.equal(RegistryPresetSchema.safeParse(changed).success, true);
      for (const [sectionIndex, section] of defaultPreset.colors.entries()) {
        for (const [tokenIndex, token] of section.tokens.entries()) {
          const next = changed.colors[sectionIndex]!.tokens[tokenIndex]!;
          assert.deepEqual(
            next[mode === "light" ? "dark" : "light"],
            token[mode === "light" ? "dark" : "light"]
          );
          if (!(token.cssVar in palette)) assert.deepEqual(next, token);
        }
      }
    }
  }
  assert.equal(generatePalette("var(--primary)", "dark"), undefined);
});

test("neutral outlines adapt subtly to accent brightness without becoming tinted", () => {
  for (const mode of ["light", "dark"] as const) {
    const blue = generatePalette("#2563eb", mode)!;
    const yellow = generatePalette("#facc15", mode)!;
    for (const token of ["--border", "--ring"] as const) {
      const blueGray = hexRgb(blue[token])!;
      const yellowGray = hexRgb(yellow[token])!;
      assert.equal(blueGray[0], blueGray[1]);
      assert.equal(blueGray[1], blueGray[2]);
      assert.equal(yellowGray[0], yellowGray[1]);
      assert.equal(yellowGray[1], yellowGray[2]);
      assert.notEqual(
        blue[token],
        yellow[token],
        "Different accent brightness should produce different grays"
      );
      assert.ok(
        mode === "light"
          ? blueGray[0]! < yellowGray[0]!
          : blueGray[0]! > yellowGray[0]!,
        "Darker accents should get more defined outlines in both appearances"
      );
    }
    for (const accent of [
      "#000000",
      "#ffffff",
      "#2563eb",
      "#facc15",
      "#8b5cf6",
    ]) {
      const palette = generatePalette(accent, mode)!;
      const border = hexRgb(palette["--border"])![0]!;
      const ring = hexRgb(palette["--ring"])![0]!;
      assert.ok(
        mode === "light"
          ? border >= 204 && border <= 225
          : border >= 56 && border <= 77
      );
      assert.ok(
        mode === "light"
          ? ring >= 148 && ring <= 174
          : ring >= 102 && ring <= 128
      );
      assert.ok(
        contrastRatio(palette["--ring"], palette["--card"])! >
          contrastRatio(palette["--border"], palette["--card"])!,
        "Focus rings should remain more defined than surface borders"
      );
    }
  }
});

test("recipes and palette generation are each one undoable transaction", () => {
  for (const action of ["recipe", "palette"]) {
    const store = createStore();
    store.set(resetPresetAtom);
    store.set(startCreatorHistoryAtom, 1000);
    const before = store.get(creatorDraftContentAtom);
    const unsubscribe = store.sub(creatorDraftContentAtom, () =>
      store.set(recordCreatorHistoryAtom, 2000)
    );
    if (action === "recipe")
      store.set(applyVisualStyleAtom, globalStyleMembers(), {
        kind: "recipe",
        id: "terminal",
      });
    else store.set(generateSimplePaletteAtom, "#8b5cf6", "both");
    const after = store.get(creatorDraftContentAtom);
    assert.notDeepEqual(after, before);
    assert.equal(store.get(creatorHistoryEntriesAtom).length, 2);
    store.set(undoCreatorAtom);
    assert.deepEqual(store.get(creatorDraftContentAtom), before);
    store.set(redoCreatorAtom);
    assert.deepEqual(store.get(creatorDraftContentAtom), after);
    unsubscribe();
  }
});

test("all elevation and quick-style candidates compile in the real preview stylesheet", async () => {
  const candidates = new Set<string>();
  const members = [SIMPLE_TARGETS[0]!];
  for (const { id } of STYLE_RECIPES) {
    playgroundCandidates(
      applyVisualStyle({}, members, { kind: "recipe", id })
    ).forEach((value) => candidates.add(value));
  }
  for (const { id } of ELEVATION_STYLES) {
    for (const intensity of [0, 1, 2])
      playgroundCandidates(
        applyVisualStyle({}, members, { kind: "elevation", id, intensity })
      ).forEach((value) => candidates.add(value));
  }
  const css = await compilePlaygroundCss(
    await (await GET()).json(),
    themeUtilitiesCss(defaultPreset),
    [...candidates]
  );
  assert.match(css, /linear-gradient/);
  assert.match(css, /color-mix\(in srgb/);
  assert.match(css, /inset/);
  assert.match(css, /text-transform: uppercase/);
});
