import type { RegistryPreset } from "@rlz/registry";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { cossColors } from "./colors";
import { cossComponentStyles } from "./components";

export const cossPreset: RegistryPreset = structuredClone(defaultPreset);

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
