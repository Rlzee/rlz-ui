import { defaultPreset } from "@rlzee/ui/styles/presets";
import { registryBaseComponents } from "@rlzee/ui/registry/base_components";
import type { RegistryPreset } from "@rlzee/registry";

export const PAGES_NEW = [
  "/docs/components/listbox",
  "/docs/components/navigation-menu",
];

export const FOUNDATION_TITLE = "Foundation";
export const BASE_COMPONENTS_TITLE = "Base Components";

export type DocsNavItem = {
  /** Docs page URL for components, preset section key for foundation. */
  id: string;
  name: string;
  description?: string;
  /** Explorer section the entry belongs to. */
  section: string;
};

export type DocsNavSection = {
  title: string;
  items: DocsNavItem[];
};

// The sections a preset carries, plus the one entry that stands above them: `info`
// is not a key of the preset data, it is the preset itself - what it is called,
// keyed and versioned.
type PresetDataSection = "base" | "colors" | "recommendations";

export type PresetSection = "info" | "groups" | PresetDataSection;

const PRESET_SECTIONS: Record<
  PresetSection,
  { name: string; description: string }
> = {
  groups: {
    name: "Style groups",
    description: "Shared appearance settings for groups of component parts",
  },
  info: {
    name: "Info",
    description: "Name, description and registry coordinates of the preset",
  },
  base: {
    name: "Base",
    description:
      "Typography, layout scale, shadow box and shared utility classes of the preset",
  },
  colors: {
    name: "Colors",
    description: "Color tokens, light and dark values",
  },
  recommendations: {
    name: "Recommendations",
    description: "Suggested fonts and icon library",
  },
};

/** Explorer entries built from the sections of a registry preset. */
export function getPresetFoundationItems(
  preset: RegistryPreset = defaultPreset
): DocsNavItem[] {
  // A section the draft does not carry has nothing to edit, so it stays out of the
  // explorer. The identity never does: every preset has one.
  const carried: PresetSection[] = (
    ["base", "colors", "recommendations"] as const
  ).filter((key) => preset[key] !== undefined);

  const entries: PresetSection[] = ["info", ...carried, "groups"];

  return entries.map((key) => ({
    id: key,
    section: FOUNDATION_TITLE,
    ...PRESET_SECTIONS[key],
  }));
}

/** Explorer entries built from the base primitives of the registry. */
export function getBaseComponentItems(): DocsNavItem[] {
  return Object.entries(registryBaseComponents).map(([id, item]) => ({
    id,
    name: item.name,
    description: item.description,
    section: BASE_COMPONENTS_TITLE,
  }));
}
