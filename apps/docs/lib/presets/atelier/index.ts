import type { RegistryPreset } from "@rlzee/registry";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { atelierColors } from "./colors";
import { atelierComponentStyles } from "./components";

export const atelierPreset: RegistryPreset = structuredClone(defaultPreset);

Object.assign(atelierPreset, {
  id: "showcase-atelier",
  name: "Atelier",
  description:
    "An editorial design system with warm paper tones, serif type and square corners.",
  colors: structuredClone(atelierColors),
});

atelierPreset.base.layout.radius = 0;
atelierPreset.base.typography.letterSpacing = -0.015;
atelierPreset.base.shadows = {
  color: "#352e27",
  opacity: 0.05,
  blur: 2,
  spread: 0,
  offsetX: 0,
  offsetY: 1,
};
atelierPreset.recommendations = {
  ...atelierPreset.recommendations,
  typography: {
    ...atelierPreset.recommendations?.typography,
    fontSans: "Georgia",
    fontHeading: "Georgia",
  },
};
atelierPreset.components = atelierComponentStyles;
