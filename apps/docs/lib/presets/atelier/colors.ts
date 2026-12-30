import { defaultPreset } from "@rlzee/ui/styles/presets";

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

const light: Palette = {
  background: "#efe9df",
  foreground: "#352e27",
  surface: "#faf6ee",
  primary: "#a9472c",
  primaryForeground: "#fffaf2",
  accent: "#e5dac8",
  muted: "#7b6b5c",
  border: "#d4c7b5",
};

const dark: Palette = {
  background: "#211d19",
  foreground: "#f1e5d1",
  surface: "#2c2620",
  primary: "#e89f72",
  primaryForeground: "#302018",
  accent: "#3e3329",
  muted: "#bcaa92",
  border: "#534536",
};

function tokens(palette: Palette): Record<string, string> {
  return {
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
  };
}

export const atelierColors = structuredClone(defaultPreset.colors);
const lightTokens = tokens(light);
const darkTokens = tokens(dark);

for (const section of atelierColors) {
  for (const token of section.tokens) {
    const lightValue = lightTokens[token.cssVar];
    const darkValue = darkTokens[token.cssVar];
    if (lightValue) token.light = { value: lightValue, swatch: lightValue };
    if (darkValue) token.dark = { value: darkValue, swatch: darkValue };
  }
}
