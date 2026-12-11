import { atom } from "jotai";
import { selectedComponentAtom } from "@/hooks/use-selected-component";
import { slugFromId } from "@creator/shared/lib/slug";
import { componentEditsAtom, presetBuilderAtom } from "./preset-builder";

export const selectedComponentEditAtom = atom((get) => {
  const selected = get(selectedComponentAtom);
  return selected ? get(componentEditsAtom)[slugFromId(selected.id)] : undefined;
});

export const presetColorsAtom = atom((get) => get(presetBuilderAtom).colors);

export const updatePresetColorAtom = atom(
  null,
  (get, set, sectionId: string, cssVar: string, mode: "light" | "dark", value: string) => {
    const preset = get(presetBuilderAtom);
    const section = preset.colors.find((item) => item.id === sectionId);
    const token = section?.tokens.find((item) => item.cssVar === cssVar);
    if (!token || token[mode].value === value) return;
    set(presetBuilderAtom, {
      ...preset,
      colors: preset.colors.map((item) => item !== section ? item : {
        ...item,
        tokens: item.tokens.map((row) => row !== token ? row : {
          ...row,
          [mode]: { ...row[mode], value },
        }),
      }),
    });
  }
);
