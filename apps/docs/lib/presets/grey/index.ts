import type { RegistryPreset } from "@rlzee/registry";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { greyColors } from "./colors";
import { greyComponentStyles } from "./components";

export const greyPreset: RegistryPreset = structuredClone(defaultPreset);

Object.assign(greyPreset, {
  id: "showcase-grey",
  name: "Grey",
  description:
    "A quiet, monochrome interface with charcoal surfaces, fine borders, square controls and crisp typography.",
  colors: structuredClone(greyColors),
});

greyPreset.base.layout.radius = 0;
greyPreset.base.typography.letterSpacing = 0;
greyPreset.base.shadows = {
  color: "#000000",
  opacity: 0,
  blur: 0,
  spread: 0,
  offsetX: 0,
  offsetY: 0,
};
greyPreset.recommendations = {
  ...greyPreset.recommendations,
  typography: {
    fontSans: "Arial",
    fontHeading: "Arial",
    fontMono: "Geist Mono",
  },
};
greyPreset.base.utilities = {
  ...greyPreset.base.utilities,
  "ui-title": "font-heading text-base font-semibold leading-tight",
  "ui-description": "text-sm leading-relaxed text-muted-foreground",
  "state-focus-ring": "outline-none border-ring ring-1 ring-ring ring-offset-2 ring-offset-background",
};
greyPreset.components = greyComponentStyles;
