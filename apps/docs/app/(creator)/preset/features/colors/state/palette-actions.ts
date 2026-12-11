import { atom } from "jotai";
import { presetBuilderAtom } from "@creator/core/state/preset-builder";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import {
  applyPalette,
  generatePalette,
  protectPaletteColors,
  type PaletteHarmony,
  type ResolvedPaletteColors,
} from "../lib/palette";
import { paletteHarmonyAtom, paletteLocksAtom } from "./palette-controls";

export const generateSimplePaletteAtom = atom(
  null,
  (
    get,
    set,
    accent: string,
    mode: "light" | "dark" | "both",
    options?: { harmony?: PaletteHarmony; resolved?: ResolvedPaletteColors }
  ) => {
    let preset = get(presetBuilderAtom);
    const harmony = options?.harmony ?? get(paletteHarmonyAtom);
    const locks = get(paletteLocksAtom);
    for (const scheme of mode === "both"
      ? (["light", "dark"] as const)
      : [mode]) {
      const palette = generatePalette(accent, scheme, harmony);
      if (!palette) return;
      const current = Object.fromEntries(
        preset.colors.flatMap((section) =>
          section.tokens.map((token) => [token.cssVar, token[scheme].value])
        )
      );
      const patch = protectPaletteColors(
        palette,
        current,
        locks[scheme],
        options?.resolved?.[scheme]
      );
      preset = applyPalette(preset, patch, scheme);
    }
    if (JSON.stringify(preset) === JSON.stringify(get(presetBuilderAtom)))
      return;
    set(creatorHistoryActionAtom, {
      kind: "colors",
      title: "Palette generated",
      detail: `${mode} · ${harmony} · ${accent}`,
    });
    set(presetBuilderAtom, preset);
  }
);

export const applyPaletteRoleAtom = atom(
  null,
  (
    get,
    set,
    vars: readonly string[],
    mode: "light" | "dark",
    value: string
  ) => {
    const values = Object.fromEntries(vars.map((cssVar) => [cssVar, value]));
    set(creatorHistoryActionAtom, {
      kind: "colors",
      title: "Palette color updated",
      detail: mode,
    });
    set(presetBuilderAtom, applyPalette(get(presetBuilderAtom), values, mode));
  }
);
