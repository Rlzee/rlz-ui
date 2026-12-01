import type { RegistryPreset } from "@rlz/registry";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { cossComponentStyles } from "./presets/coss";
import { cossColors } from "./presets/coss-colors";
import { showcaseComponentStyles } from "./showcase-component-styles";

type Palette = {
  background: string;
  foreground: string;
  surface: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  muted: string;
  border: string;
};

function makePreset(
  id: string,
  name: string,
  description: string,
  radius: number,
  font: string,
  light: Palette,
  dark: Palette,
  softShadow = false
): RegistryPreset {
  const preset = structuredClone(defaultPreset);
  Object.assign(preset, { id: `showcase-${id}`, name, description });
  preset.base.layout.radius = radius;
  preset.base.typography.letterSpacing = id === "atelier" ? -0.015 : 0;
  preset.base.shadows = {
    color: light.foreground,
    opacity: softShadow ? 0.12 : 0.05,
    blur: softShadow ? 18 : 2,
    spread: 0,
    offsetX: 0,
    offsetY: softShadow ? 6 : 1,
  };
  preset.recommendations = {
    ...preset.recommendations,
    typography: {
      ...preset.recommendations?.typography,
      fontSans: font,
      fontHeading: font,
    },
  };
  const tokens = (palette: Palette): Record<string, string> => ({
    "--background": palette.background,
    "--foreground": palette.foreground,
    "--primary": palette.primary,
    "--primary-foreground": palette.primaryForeground,
    "--secondary": palette.surface,
    "--secondary-foreground": palette.foreground,
    "--card": palette.surface,
    "--card-foreground": palette.foreground,
    "--popover": palette.surface,
    "--popover-foreground": palette.foreground,
    "--input": palette.surface,
    "--border": palette.border,
    "--ring": palette.primary,
    "--accent": palette.accent,
    "--accent-foreground": palette.foreground,
    "--muted": palette.muted,
    "--muted-foreground": palette.muted,
    "--sidebar-background": palette.surface,
    "--sidebar-border": palette.border,
  });
  const lightTokens = tokens(light);
  const darkTokens = tokens(dark);
  for (const section of preset.colors) {
    for (const token of section.tokens) {
      const lightValue = lightTokens[token.cssVar];
      const darkValue = darkTokens[token.cssVar];
      if (lightValue) token.light = { value: lightValue, swatch: lightValue };
      if (darkValue) token.dark = { value: darkValue, swatch: darkValue };
    }
  }
  return preset;
}

const atelierComponents = showcaseComponentStyles({
  button: {
    Root: "rounded-none border border-foreground px-5 text-xs uppercase tracking-[0.12em] shadow-[3px_3px_0_var(--border)] active:translate-y-px active:shadow-none",
  },
  card: {
    Root: "gap-5 rounded-none border-2 border-foreground bg-card shadow-[5px_5px_0_var(--border)]",
    Title: "text-base font-normal uppercase tracking-[0.08em]",
    Footer: "border-t-2 border-foreground bg-accent px-6 py-4",
  },
  input: {
    Root: "rounded-none border-0 border-b-2 border-foreground bg-transparent shadow-none",
  },
  checkbox: {
    Root: "rounded-none border-foreground",
    Indicator: "rounded-none",
  },
  switch: {
    Root: "h-6 w-11 rounded-none border-2 border-foreground p-0.5",
    Thumb: "size-4 rounded-none data-checked:translate-x-5",
  },
});
const cossPreset = structuredClone(defaultPreset);
Object.assign(cossPreset, {
  id: "showcase-coss",
  name: "coss-inspired",
  description:
    "An independent rlz-ui preset inspired by coss ui (https://coss.com/ui, MIT). Restyles existing parts only; CardFrame is not included.",
  colors: structuredClone(cossColors),
});
cossPreset.base.layout.radius = 0.625;
cossPreset.base.shadows = {
  color: "var(--color-black)",
  opacity: 0.05,
  blur: 2,
  spread: 0,
  offsetX: 0,
  offsetY: 1,
};
cossPreset.recommendations = {
  ...cossPreset.recommendations,
  typography: {
    ...cossPreset.recommendations?.typography,
    fontSans: "Inter Variable",
    fontHeading: "Inter Variable",
  },
};
cossPreset.components = cossComponentStyles;
cossPreset.base.utilities = {
  ...cossPreset.base.utilities,
  "ui-title": "font-bold font-heading text-xl leading-none",
};

export const SHOWCASE_PRESETS = [
  {
    id: "default",
    label: "Default",
    caption: "The original rlz-ui. No preset applied.",
    swatch: "#71717a",
    preset: structuredClone(defaultPreset),
  },
  {
    id: "coss",
    label: "coss",
    caption: "Layered surfaces. Precise controls.",
    swatch: "#a3a3a3",
    preset: cossPreset,
    reference: { label: "coss ui", href: "https://coss.com/ui" },
  },
  {
    id: "atelier",
    label: "Atelier",
    caption: "Warm tones. An editorial feel.",
    swatch: "#b65836",
    preset: makePreset(
      "atelier",
      "Atelier",
      "An editorial design system with warm paper tones, serif type and square corners.",
      0,
      "Georgia",
      {
        background: "#efe9df",
        foreground: "#352e27",
        surface: "#faf6ee",
        primary: "#a9472c",
        primaryForeground: "#fffaf2",
        accent: "#e5dac8",
        muted: "#7b6b5c",
        border: "#d4c7b5",
      },
      {
        background: "#211d19",
        foreground: "#f1e5d1",
        surface: "#2c2620",
        primary: "#e89f72",
        primaryForeground: "#302018",
        accent: "#3e3329",
        muted: "#bcaa92",
        border: "#534536",
      }
    ),
  },
] as const;

SHOWCASE_PRESETS[2].preset.components = atelierComponents;

export function findShowcasePreset(id: string | null) {
  return SHOWCASE_PRESETS.find((item) => item.id === id);
}

export function showcaseCreatorHref(id: string) {
  if (id === "default") return "/preset/create";
  return `/preset/create?preset=${encodeURIComponent(id)}`;
}
