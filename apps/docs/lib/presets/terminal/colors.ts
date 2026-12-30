import { defaultPreset } from "@rlzee/ui/styles/presets";

const palette: Record<string, readonly [string, string]> = {
  "--background": ["#f1f7ed", "#090b08"],
  "--foreground": ["#183015", "#9cf777"],
  "--primary": ["#246b0a", "#66ff00"],
  "--primary-foreground": ["#ffffff", "#081000"],
  "--secondary": ["#e2edda", "#111e0a"],
  "--secondary-foreground": ["#315725", "#b6ed94"],
  "--accent": ["#d4e9c8", "#18300c"],
  "--accent-foreground": ["#1b4e08", "#9dff65"],
  "--card": ["#f9fcf6", "#070a05"],
  "--card-foreground": ["#183015", "#9cf777"],
  "--popover": ["#f9fcf6", "#0c1208"],
  "--popover-foreground": ["#183015", "#9cf777"],
  "--muted": ["#49623d", "#85a473"],
  "--muted-foreground": ["#526d45", "#85a473"],
  "--border": ["#82a76b", "#365c1e"],
  "--input": ["#f9fcf6", "#080e05"],
  "--ring": ["#246b0a", "#66ff00"],
  "--destructive": ["#b32222", "#ff6262"],
  "--destructive-foreground": ["#ffffff", "#160303"],
  "--success": ["#246b0a", "#66ff00"],
  "--info": ["#256780", "#7ed3e8"],
  "--warning": ["#805900", "#ffc12b"],
  "--sidebar-background": ["#e8f0e2", "#090d06"],
  "--sidebar-border": ["#82a76b", "#365c1e"],
  "--chart-1": ["#246b0a", "#66ff00"],
  "--chart-2": ["#805900", "#ffc12b"],
  "--chart-3": ["#437f35", "#a3e86b"],
  "--chart-4": ["#256780", "#7ed3e8"],
  "--chart-5": ["#b32222", "#ff6262"],
};

export const terminalColors = structuredClone(defaultPreset.colors);

for (const section of terminalColors) {
  for (const token of section.tokens) {
    const values = palette[token.cssVar];
    if (!values) continue;
    token.light = { value: values[0], swatch: values[0] };
    token.dark = { value: values[1], swatch: values[1] };
  }
}
