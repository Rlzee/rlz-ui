import type { RegistryPreset } from "@rlzee/registry";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { neuroColors } from "./colors";
import { neuroComponentStyles } from "./components";

export const neuroPreset: RegistryPreset = structuredClone(defaultPreset);

Object.assign(neuroPreset, {
  id: "showcase-neuro",
  name: "Neuro",
  description:
    "Friendly neobrutalism: warm cream, bold ink outlines, vivid red, yellow, violet and mint, with crisp offset shadows and tactile controls.",
  colors: structuredClone(neuroColors),
});

neuroPreset.base.layout.radius = 0.375;
neuroPreset.base.typography.letterSpacing = -0.02;
neuroPreset.base.shadows = {
  color: "#101010",
  opacity: 1,
  blur: 0,
  spread: 0,
  offsetX: 4,
  offsetY: 4,
};
neuroPreset.recommendations = {
  ...neuroPreset.recommendations,
  typography: {
    fontSans: "Inter Variable",
    fontHeading: "Inter Variable",
    fontMono: "Geist Mono",
  },
};
neuroPreset.base.utilities = {
  ...neuroPreset.base.utilities,
  "ui-title": "font-heading text-xl font-black tracking-tight leading-tight",
  "ui-description": "text-sm leading-relaxed text-muted-foreground",
  "state-focus-ring": "outline-none border-ring ring-2 ring-ring ring-offset-4 ring-offset-background",
};
neuroPreset.components = neuroComponentStyles;
