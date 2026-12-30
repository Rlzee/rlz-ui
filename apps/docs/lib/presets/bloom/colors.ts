import { defaultPreset } from "@rlzee/ui/styles/presets";

const palette: Record<string, readonly [string, string]> = {
  "--background": ["#f5f0ff", "#191423"],
  "--foreground": ["#302344", "#f4edff"],
  "--primary": ["#7040c0", "#c5a3ff"],
  "--primary-foreground": ["#ffffff", "#28153f"],
  "--secondary": ["#e5f3c6", "#303c25"],
  "--secondary-foreground": ["#3c5420", "#d4edab"],
  "--accent": ["#e9ddff", "#3b2b52"],
  "--accent-foreground": ["#4c287e", "#ebdcff"],
  "--card": ["#fffcff", "#241c30"],
  "--card-foreground": ["#302344", "#f4edff"],
  "--popover": ["#fffcff", "#2c223b"],
  "--popover-foreground": ["#302344", "#f4edff"],
  "--muted": ["#6a5978", "#b7a7c7"],
  "--muted-foreground": ["#756582", "#b7a7c7"],
  "--border": ["#e0d5ed", "#443450"],
  "--input": ["#fffcff", "#21192d"],
  "--ring": ["#9060cf", "#c5a3ff"],
  "--destructive": ["#bd345b", "#ed7b9b"],
  "--destructive-foreground": ["#ffffff", "#30101c"],
  "--success": ["#347350", "#91d4a9"],
  "--info": ["#4c6caf", "#a9c5ff"],
  "--warning": ["#94601e", "#ebc17d"],
  "--sidebar-background": ["#ede5fa", "#20192c"],
  "--sidebar-border": ["#ddd0ef", "#3b2e49"],
  "--chart-1": ["#8050c5", "#c5a3ff"],
  "--chart-2": ["#398468", "#83d7b1"],
  "--chart-3": ["#c96796", "#f0a3c8"],
  "--chart-4": ["#b48635", "#e7c37a"],
  "--chart-5": ["#6384ba", "#9ebff0"],
};

export const bloomColors = structuredClone(defaultPreset.colors);

for (const section of bloomColors) {
  for (const token of section.tokens) {
    const values = palette[token.cssVar];
    if (!values) continue;
    token.light = { value: values[0], swatch: values[0] };
    token.dark = { value: values[1], swatch: values[1] };
  }
}
