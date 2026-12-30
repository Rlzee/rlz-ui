"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { RegistryPreset } from "@rlzee/registry";
import { showcasePartClass } from "@/lib/presets/component-styles";

const PresetContext = createContext<RegistryPreset | null>(null);

export function PresetExamplesProvider({ preset, children }: {
  preset: RegistryPreset;
  children: ReactNode;
}) {
  return <PresetContext.Provider value={preset}>{children}</PresetContext.Provider>;
}

export function usePart() {
  const preset = useContext(PresetContext);
  if (!preset) throw new Error("usePart must be used within PresetExamplesProvider");
  return (component: string, name = "Root", variants: Record<string, string> = {}) => showcasePartClass(preset, component, name, variants);
}
