import { defaultPreset } from "@rlzee/ui/styles/presets";

// Each pair is light / dark. Keep interface and chart colors strictly neutral;
// status colors retain their semantic meaning.
const palette: Record<string, readonly [string, string]> = {
  "--background": ["#fafafa", "#111111"],
  "--foreground": ["#171717", "#ededed"],
  "--primary": ["#171717", "#fafafa"],
  "--primary-foreground": ["#fafafa", "#111111"],
  "--secondary": ["#eeeeee", "#222222"],
  "--secondary-foreground": ["#171717", "#ededed"],
  "--accent": ["#e8e8e8", "#292929"],
  "--accent-foreground": ["#111111", "#fafafa"],
  "--card": ["#ffffff", "#151515"],
  "--card-foreground": ["#171717", "#ededed"],
  "--popover": ["#ffffff", "#181818"],
  "--popover-foreground": ["#171717", "#ededed"],
  "--muted": ["#666666", "#a1a1a1"],
  "--muted-foreground": ["#666666", "#a3a3a3"],
  "--border": ["#dedede", "#282828"],
  "--input": ["#ffffff", "#151515"],
  "--ring": ["#737373", "#a3a3a3"],
  "--sidebar-background": ["#fafafa", "#111111"],
  "--sidebar-border": ["#e5e5e5", "#222222"],
  "--chart-1": ["#262626", "#ededed"],
  "--chart-2": ["#525252", "#bdbdbd"],
  "--chart-3": ["#737373", "#929292"],
  "--chart-4": ["#a3a3a3", "#686868"],
  "--chart-5": ["#d4d4d4", "#454545"],
};

export const greyColors = structuredClone(defaultPreset.colors);

for (const section of greyColors) {
  for (const token of section.tokens) {
    const values = palette[token.cssVar];
    if (!values) continue;
    token.light = { value: values[0], swatch: values[0] };
    token.dark = { value: values[1], swatch: values[1] };
  }
}
