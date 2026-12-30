import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { RegistryPresetSchema } from "@rlzee/registry";
import {
  PALETTE_HARMONIES,
  generatePalette,
  hexRgb,
  protectPaletteColors,
  contrastRatio,
  paletteContrastIssues,
  type PaletteHarmony,
} from "@creator/features/colors/lib/palette";
import {
  paletteLocksAtom,
  setPaletteLockAtom,
  paletteHarmonyAtom,
} from "@creator/features/colors/state/palette-controls";
import {
  generateSimplePaletteAtom,
  applyPaletteRoleAtom,
} from "@creator/features/colors/state/palette-actions";
import { presetBuilderAtom, resetPresetAtom } from "@creator/core/state/preset-builder";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import {
  creatorHistoryEntriesAtom,
  startCreatorHistoryAtom,
  recordCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";

test("generated muted tracks stay distinct from accent surfaces", () => {
  assert.equal(generatePalette("#ffa2a2", "dark", "neutral")!["--accent"], "#2e2e2e");
  assert.equal(generatePalette("#ffa2a2", "light", "neutral")!["--accent"], "#f0f0f0");
  for (const seed of ["#ffa2a2", "#193cb8", "#808080", "#000000", "#ffffff"]) {
    for (const mode of ["light", "dark"] as const) {
      for (const { id } of PALETTE_HARMONIES) {
        const palette = generatePalette(seed, mode, id)!;
        assert.notEqual(palette["--muted"], palette["--accent"], `${seed} ${mode} ${id}`);
      }
    }
  }
});

test("harmonies create distinct directions while preserving primary, neutral outlines and outline surfaces", () => {
  for (const mode of ["light", "dark"] as const) {
    const outputs = new Set<string>();
    for (const { id } of PALETTE_HARMONIES) {
      const palette = generatePalette("#193cb8", mode, id)!;
      outputs.add(JSON.stringify(palette));
      assert.equal(palette["--primary"], "#193cb8");
      assert.equal(palette["--secondary"], palette["--card"]);
      assert.equal(paletteContrastIssues(palette).length, 0, `${id} ${mode}`);
      for (const key of ["--ring", "--border"] as const) {
        const channels = hexRgb(palette[key])!;
        assert.equal(channels[0], channels[1]);
        assert.equal(channels[1], channels[2]);
      }
      if (id === "neutral") {
        for (const key of [
          "--background",
          "--card",
          "--muted",
          "--accent",
        ] as const) {
          const channels = hexRgb(palette[key])!;
          assert.equal(channels[0], channels[1]);
          assert.equal(channels[1], channels[2]);
        }
      }
    }
    assert.equal(outputs.size, PALETTE_HARMONIES.length);
  }
  assert.equal(
    generatePalette("#193cb8", "light", "unknown" as PaletteHarmony),
    undefined
  );
});

test("deep black keeps a black background and neutral charcoal surfaces with any accent", () => {
  for (const accent of ["#ff5964", "#193cb8", "#000000", "#ffffff"]) {
    const palette = generatePalette(accent, "dark", "deep-black")!;
    assert.equal(palette["--background"], "#000000");
    assert.equal(palette["--primary"], accent);
    assert.equal(palette["--card"], "#0a0a0a");
    assert.equal(palette["--secondary"], palette["--card"]);
    for (const key of [
      "--card",
      "--muted",
      "--accent",
      "--border",
      "--ring",
    ] as const) {
      const [r, g, b] = hexRgb(palette[key])!;
      assert.equal(r, g);
      assert.equal(g, b);
    }
    assert.deepEqual(paletteContrastIssues(palette), []);
  }
});

test("achromatic seeds give every harmony distinct, neutral surfaces", () => {
  for (const accent of ["#000000", "#ffffff", "#777777"]) {
    for (const mode of ["light", "dark"] as const) {
      const surfaces = new Set<string>();
      for (const { id } of PALETTE_HARMONIES) {
        const palette = generatePalette(accent, mode, id)!;
        assert.equal(palette["--primary"], accent);
        const keys = ["--background", "--card", "--muted", "--accent"] as const;
        surfaces.add(JSON.stringify(keys.map((key) => palette[key])));
        for (const key of keys) {
          const [r, g, b] = hexRgb(palette[key])!;
          assert.equal(r, g);
          assert.equal(g, b);
        }
        assert.deepEqual(paletteContrastIssues(palette), []);
        assert.ok(
          contrastRatio(palette["--accent-foreground"], palette["--accent"])! >=
            4.5
        );
        assert.equal(palette["--secondary"], palette["--card"]);
      }
      assert.equal(
        surfaces.size,
        PALETTE_HARMONIES.length,
        `${accent} ${mode}`
      );
    }
  }
});

test("all harmonies remain readable for saturated and achromatic accents", () => {
  assert.notEqual(
    generatePalette("#193cb8", "light", "tinted")!["--card"],
    generatePalette("#193cb8", "light", "neutral")!["--card"],
    "Tinted surfaces should remain subtly colored in light mode too"
  );
  for (const accent of [
    "#ff0000",
    "#00ff00",
    "#0000ff",
    "#ffff00",
    "#ffffff",
    "#000000",
    "#777777",
  ]) {
    for (const mode of ["light", "dark"] as const) {
      for (const { id } of PALETTE_HARMONIES) {
        const palette = generatePalette(accent, mode, id)!;
        const patch = protectPaletteColors(palette, {}, []);
        assert.deepEqual(
          paletteContrastIssues(patch),
          [],
          `${accent} ${id} ${mode}`
        );
      }
    }
  }
});

test("locks preserve exact values and metadata separately for each appearance", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(applyPaletteRoleAtom, ["--background"], "light", "#111218");
  store.set(applyPaletteRoleAtom, ["--primary"], "light", "#193cb8");
  const before = store.get(presetBuilderAtom);
  const oldTokens = before.colors.flatMap((section) => section.tokens);
  store.set(setPaletteLockAtom, "light", ["--background", "--primary"], true);
  store.set(generateSimplePaletteAtom, "#facc15", "both", {
    harmony: "complementary",
  });
  const after = store.get(presetBuilderAtom);
  const tokens = after.colors.flatMap((section) => section.tokens);
  for (const key of ["--background", "--primary"]) {
    assert.deepEqual(
      tokens.find((token) => token.cssVar === key)!.light,
      oldTokens.find((token) => token.cssVar === key)!.light
    );
  }
  assert.equal(
    tokens.find((token) => token.cssVar === "--primary")!.dark.value,
    "#facc15"
  );
  assert.ok(
    contrastRatio(
      tokens.find((token) => token.cssVar === "--foreground")!.light.value,
      "#111218"
    )! >= 4.5
  );
  assert.ok(
    contrastRatio(
      tokens.find((token) => token.cssVar === "--primary-foreground")!.light
        .value,
      "#193cb8"
    )! >= 4.5
  );
  for (const token of tokens.filter((token) =>
    /--(?:chart-|success|warning|info|destructive)/.test(token.cssVar)
  )) {
    assert.deepEqual(
      token,
      oldTokens.find((old) => old.cssVar === token.cssVar)
    );
  }
  assert.equal(RegistryPresetSchema.safeParse(after).success, true);
});

test("locked foregrounds are never overwritten, even when their contrast is low", () => {
  const generated = generatePalette("#193cb8", "light")!;
  const current = { "--primary": "#193cb8", "--primary-foreground": "#193cb8" };
  const patch = protectPaletteColors(generated, current, [
    "--primary",
    "--primary-foreground",
  ]);
  assert.equal("--primary-foreground" in patch, false);
  const issues = paletteContrastIssues({ ...current, ...patch });
  assert.ok(
    issues.some(
      (issue) =>
        issue.foreground === "--primary-foreground" && issue.ratio === 1
    )
  );
  assert.deepEqual(
    paletteContrastIssues({
      "--foreground": "var(--custom)",
      "--background": "#ffffff",
    }),
    []
  );
});

test("unlocked foregrounds adapt to resolved CSS locks and opposite surfaces when possible", () => {
  const generated = generatePalette("#193cb8", "light")!;
  const current = { "--background": "oklch(0 0 0)", "--card": "#ffffff" };
  const patch = protectPaletteColors(
    generated,
    current,
    ["--background", "--card"],
    { "--background": "#000000" }
  );
  assert.equal("--background" in patch, false);
  assert.equal("--card" in patch, false);
  assert.ok(contrastRatio(patch["--muted-foreground"]!, "#000000")! >= 4.5);
  assert.ok(contrastRatio(patch["--muted-foreground"]!, "#ffffff")! >= 4.5);
  assert.ok(contrastRatio(patch["--foreground"]!, "#000000")! >= 4.5);
});

test("locks and harmony preferences do not change design/history and do not leak to a new preset", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  const before = store.get(creatorDraftContentAtom);
  store.set(setPaletteLockAtom, "light", ["--card", "--secondary"], true);
  store.set(paletteHarmonyAtom, "neutral");
  assert.equal(store.get(creatorDraftContentAtom), before);
  assert.deepEqual(store.get(paletteLocksAtom).light, [
    "--card",
    "--secondary",
  ]);
  store.set(setPaletteLockAtom, "light", ["--card"], false);
  assert.deepEqual(store.get(paletteLocksAtom).light, ["--secondary"]);
  store.set(resetPresetAtom);
  assert.deepEqual(store.get(paletteLocksAtom), { light: [], dark: [] });
});

test("locked generation remains one undoable action, without undoing lock preferences", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  store.set(startCreatorHistoryAtom, 1000);
  const before = store.get(creatorDraftContentAtom);
  const unsubscribe = store.sub(creatorDraftContentAtom, () =>
    store.set(recordCreatorHistoryAtom, 2000)
  );
  store.set(setPaletteLockAtom, "light", ["--background"], true);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 1);
  store.set(generateSimplePaletteAtom, "#193cb8", "both", {
    harmony: "analogous",
    resolved: { light: { "--background": "#fafafa" } },
  });
  const after = store.get(creatorDraftContentAtom);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 2);
  store.set(undoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), before);
  assert.deepEqual(store.get(paletteLocksAtom).light, ["--background"]);
  store.set(redoCreatorAtom);
  assert.deepEqual(store.get(creatorDraftContentAtom), after);
  unsubscribe();
});

test("fully locked generation is a no-op and manual editing is still allowed", () => {
  const store = createStore();
  store.set(resetPresetAtom);
  const keys = Object.keys(generatePalette("#193cb8", "light")!);
  for (const scheme of ["light", "dark"] as const)
    store.set(setPaletteLockAtom, scheme, keys, true);
  const before = store.get(presetBuilderAtom);
  store.set(generateSimplePaletteAtom, "#193cb8", "both", {
    harmony: "monochrome",
  });
  assert.equal(store.get(presetBuilderAtom), before);
  store.set(applyPaletteRoleAtom, ["--background"], "light", "#ffffff");
  assert.equal(
    store
      .get(presetBuilderAtom)
      .colors.flatMap((section) => section.tokens)
      .find((token) => token.cssVar === "--background")!.light.value,
    "#ffffff"
  );
});
