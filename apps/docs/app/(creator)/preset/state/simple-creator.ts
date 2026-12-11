import { atom } from "jotai";
import { componentEditsAtom, presetBuilderAtom } from "./preset-builder";
import {
  applyVisualStyle,
  visualStyle,
  typographyMembers,
  type VisualStyleAction,
} from "../lib/style-recipes";
import {
  applyPalette,
  generatePalette,
  protectPaletteColors,
  type PaletteHarmony,
  type ResolvedPaletteColors,
} from "../lib/simple-palette";
import { paletteHarmonyAtom, paletteLocksAtom } from "./palette-controls";
import { creatorHistoryActionAtom } from "./creator-history-action";
import {
  applySimpleProperty,
  resetSimpleProperty,
  SIMPLE_PROPERTIES,
} from "../lib/simple-creator";
import type { GroupMember } from "../lib/style-groups";
import { editGroupParts } from "../lib/style-groups";
import { cn } from "@rlz/ui/lib/cn";

export const COMPONENT_COLOR_CHOICES = {
  bg: [
    ["transparent", "Transparent"],
    ["background", "Page"],
    ["card", "Surface"],
    ["accent", "Soft accent"],
    ["primary", "Primary"],
  ],
  text: [
    ["foreground", "Default"],
    ["card-foreground", "Surface text"],
    ["muted-foreground", "Secondary"],
    ["primary", "Primary"],
    ["primary-foreground", "On primary"],
  ],
  border: [
    ["border", "Subtle"],
    ["foreground", "Text"],
    ["primary", "Primary"],
  ],
} as const;

export const applyComponentColorAtom = atom(
  null,
  (
    get,
    set,
    members: GroupMember[],
    channel: keyof typeof COMPONENT_COLOR_CHOICES,
    value: string
  ) => {
    if (
      !members.length ||
      !COMPONENT_COLOR_CHOICES[channel]?.some(([key]) => key === value)
    )
      return;
    const current = get(componentEditsAtom);
    const next = editGroupParts(current, members, (classes) =>
      cn(classes, `${channel}-${value}`)
    );
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Component color updated",
      detail: channel,
    });
    set(componentEditsAtom, next);
  }
);

export const applyVisualStyleAtom = atom(
  null,
  (get, set, members: GroupMember[], action: VisualStyleAction) => {
    const style = visualStyle(action);
    if (!style) return;
    const current = get(componentEditsAtom);
    const next = applyVisualStyle(current, members, action);
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: `${style.label} ${action.kind} applied`,
      detail: `${members.length} selected parts`,
    });
    set(componentEditsAtom, next);
  }
);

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

export const applyTypographyScaleAtom = atom(
  null,
  (get, set, scale: string) => {
    const sizes: Record<string, [string, string]> = {
      small: ["xs", "base"],
      regular: ["sm", "lg"],
      large: ["base", "xl"],
    };
    const size = sizes[scale];
    if (!size) return;
    const current = get(componentEditsAtom);
    const body = applySimpleProperty(
      current,
      typographyMembers("body"),
      "text",
      size[0]
    );
    const next = applySimpleProperty(
      body,
      typographyMembers("heading"),
      "text",
      size[1]
    );
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Font scale updated",
      detail: scale,
    });
    set(componentEditsAtom, next);
  }
);

export const applySimplePropertyAtom = atom(
  null,
  (get, set, members: GroupMember[], prefix: string, value: string) => {
    const current = get(componentEditsAtom);
    const next = applySimpleProperty(current, members, prefix, value);
    if (next === current) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: `${
        SIMPLE_PROPERTIES.find((item) => item.prefix === prefix)!.label
      } updated`,
      detail: "Simple mode · Multiple components",
    });
    set(componentEditsAtom, next);
  }
);

export const resetSimplePropertyAtom = atom(
  null,
  (get, set, members: GroupMember[], prefix: string) => {
    const current = get(componentEditsAtom);
    const next = resetSimpleProperty(current, members, prefix);
    if (next === current) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: `${
        SIMPLE_PROPERTIES.find((item) => item.prefix === prefix)!.label
      } restored`,
      detail: "Simple mode · Selected components",
    });
    set(componentEditsAtom, next);
  }
);
