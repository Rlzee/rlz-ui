import { defaultPreset } from "@rlz/ui/styles/presets";
import { atelierPreset } from "./presets/atelier";
import { cossPreset } from "./presets/coss";

export const SHOWCASE_PRESETS = [
  {
    id: "default",
    label: "Default",
    caption: "The original rlz-ui. No preset applied.",
    swatch: "#71717a",
    preset: structuredClone(defaultPreset),
  },
  {
    id: "coss",
    label: "coss",
    caption: "Layered surfaces. Precise controls.",
    swatch: "#a3a3a3",
    preset: cossPreset,
    reference: { label: "coss ui", href: "https://coss.com/ui" },
  },
  {
    id: "atelier",
    label: "Atelier",
    caption: "Warm tones. An editorial feel.",
    swatch: "#b65836",
    preset: atelierPreset,
  },
] as const;

export function findShowcasePreset(id: string | null) {
  return SHOWCASE_PRESETS.find((item) => item.id === id);
}

export function showcaseCreatorHref(id: string) {
  if (id === "default") return "/preset/create";
  return `/preset/create?preset=${encodeURIComponent(id)}`;
}
