import { defaultPreset } from "@rlzee/ui/styles/presets";
import { atelierPreset } from "./presets/atelier";
import { greyPreset } from "./presets/grey";
import { bloomPreset } from "./presets/bloom";
import { terminalPreset } from "./presets/terminal";
import { neuroPreset } from "./presets/neuro";

export const SHOWCASE_PRESETS = [
  {
    id: "default",
    label: "Default",
    caption: "The original rlz-ui. No preset applied.",
    swatch: "#71717a",
    preset: structuredClone(defaultPreset),
  },
  {
    id: "grey",
    label: "Grey",
    caption: "Quiet greys. Sharp edges. Nothing extra.",
    swatch: "#737373",
    preset: greyPreset,
  },
  {
    id: "bloom",
    label: "Bloom",
    caption: "Squishy controls. Bold curves. A playful touch.",
    swatch: "#a780d9",
    preset: bloomPreset,
  },
  {
    id: "atelier",
    label: "Atelier",
    caption: "Warm tones. An editorial feel.",
    swatch: "#b65836",
    preset: atelierPreset,
  },
  {
    id: "terminal",
    label: "Terminal",
    caption: "Phosphor green. System online.",
    swatch: "#66ff00",
    preset: terminalPreset,
  },
  {
    id: "neuro",
    label: "Neuro",
    caption: "Bold ink. Bright colors. Hard shadows.",
    swatch: "#ff5555",
    preset: neuroPreset,
  },
] as const;

export function findShowcasePreset(id: string | null) {
  return SHOWCASE_PRESETS.find((item) => item.id === id);
}

export function showcaseCreatorHref(id: string) {
  if (id === "default") return "/preset/create";
  return `/preset/create?preset=${encodeURIComponent(id)}`;
}
