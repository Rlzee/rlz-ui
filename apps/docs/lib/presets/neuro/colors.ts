import { defaultPreset } from "@rlzee/ui/styles/presets";

const palette: Record<string, readonly [string, string]> = {
  "--background": ["#f6f3e7", "#24231f"],
  "--foreground": ["#101010", "#faf5e5"],
  "--primary": ["#ff5555", "#ff7676"],
  "--primary-foreground": ["#101010", "#101010"],
  "--secondary": ["#ffdc58", "#f4cf58"],
  "--secondary-foreground": ["#101010", "#101010"],
  "--accent": ["#ded2f6", "#57476d"],
  "--accent-foreground": ["#101010", "#faf5e5"],
  "--card": ["#fffcf2", "#302e28"],
  "--card-foreground": ["#101010", "#faf5e5"],
  "--popover": ["#fffcf2", "#353229"],
  "--popover-foreground": ["#101010", "#faf5e5"],
  "--muted": ["#4d4a41", "#c5bfac"],
  "--muted-foreground": ["#57544a", "#c5bfac"],
  "--border": ["#101010", "#e7dfc9"],
  "--input": ["#fffcf2", "#302e28"],
  "--ring": ["#5144cb", "#b7a3ff"],
  "--destructive": ["#b92e36", "#ff9595"],
  "--destructive-foreground": ["#ffffff", "#101010"],
  "--success": ["#246748", "#8ce0ac"],
  "--info": ["#5144cb", "#b7a3ff"],
  "--warning": ["#825b00", "#f4cf58"],
  "--sidebar-background": ["#fffcf2", "#302e28"],
  "--sidebar-border": ["#101010", "#e7dfc9"],
  "--chart-1": ["#6555ed", "#a091ff"],
  "--chart-2": ["#ff5555", "#ff7676"],
  "--chart-3": ["#ffdc58", "#f4cf58"],
  "--chart-4": ["#6acb91", "#8ce0ac"],
  "--chart-5": ["#bf9de8", "#d0b1f3"],
};

export const neuroColors = structuredClone(defaultPreset.colors);

for (const section of neuroColors) {
  for (const token of section.tokens) {
    const values = palette[token.cssVar];
    if (!values) continue;
    token.light = { value: values[0], swatch: values[0] };
    token.dark = { value: values[1], swatch: values[1] };
  }
}
