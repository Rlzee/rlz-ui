import type { RegistryPreset } from "@rlzee/registry";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { bloomColors } from "./colors";
import { bloomComponentStyles } from "./components";

export const bloomPreset: RegistryPreset = structuredClone(defaultPreset);

Object.assign(bloomPreset, {
  id: "showcase-bloom",
  name: "Bloom",
  description:
    "A playful, tactile design system: raised pill buttons, oversized soft controls, floating cards, lavender and pistachio surfaces, and bold friendly typography.",
  colors: structuredClone(bloomColors),
});

bloomPreset.base.layout.radius = 1.5;
bloomPreset.base.typography.letterSpacing = -0.01;
bloomPreset.base.shadows = {
  color: "#7860b0",
  opacity: 0.14,
  blur: 28,
  spread: -6,
  offsetX: 0,
  offsetY: 10,
};
bloomPreset.recommendations = {
  ...bloomPreset.recommendations,
  typography: {
    fontSans: "Trebuchet MS",
    fontHeading: "Trebuchet MS",
    fontMono: "Geist Mono",
  },
};
bloomPreset.base.utilities = {
  ...bloomPreset.base.utilities,
  "ui-title": "font-heading text-2xl font-bold tracking-tight leading-tight",
  "ui-description": "text-sm leading-relaxed text-muted-foreground",
  "state-focus-ring": "outline-none border-ring ring-4 ring-ring/20",
};
bloomPreset.components = bloomComponentStyles;
