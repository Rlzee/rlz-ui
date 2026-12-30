import {
  convertIconOverrides,
  getIconOverride,
  ICON_LIBS,
  missingIconLibraryWarnings,
  resolveIcon,
  type ComponentIcon,
  type IconConfig,
  type IconLibraries,
  type IconLib,
  type IconOverrides,
  type RegistryPreset,
  type ResolvedIcon,
} from "@rlzee/registry";
import { registryBaseComponents } from "@rlzee/ui/registry/base_components";
import { registryComponents } from "@rlzee/ui/registry/components";

const registryComponentsWithIcons = {
  ...registryBaseComponents,
  ...registryComponents,
} as Record<string, { icons?: readonly ComponentIcon[] }>;

export const DEFAULT_ICON_LIBRARY: IconLib = "lucide";

export function componentIcons(slug: string): readonly ComponentIcon[] {
  return registryComponentsWithIcons[slug]?.icons ?? [];
}

export function iconLibraryOf(preset: RegistryPreset): IconLib {
  const library = preset.recommendations?.icons?.library;
  return library && Object.hasOwn(ICON_LIBS, library)
    ? library
    : DEFAULT_ICON_LIBRARY;
}

export function iconOverridesForComponent(
  preset: RegistryPreset,
  slug: string
): Record<string, IconLibraries> | undefined {
  const overrides = preset.recommendations?.icons?.overrides;
  if (!overrides || !Object.hasOwn(overrides, slug)) return undefined;
  return overrides[slug];
}

export function iconOverrideFor(
  preset: RegistryPreset,
  slug: string,
  iconName: string
): IconLibraries | undefined {
  return getIconOverride(
    preset.recommendations?.icons?.overrides,
    slug,
    iconName
  );
}

export function resolveComponentIcon(
  preset: RegistryPreset,
  slug: string,
  icon: ComponentIcon
): ResolvedIcon {
  return resolveIcon(
    icon,
    iconLibraryOf(preset),
    iconOverrideFor(preset, slug, icon.name)
  );
}

/**
 * The icon configuration sent to the preview/export endpoints. Overrides live
 * in the preset, so every consumer sees the same source of truth.
 */
export function iconConfigFromPreset(preset: RegistryPreset): IconConfig {
  const config: IconConfig = { library: iconLibraryOf(preset) };
  const overrides = preset.recommendations?.icons?.overrides;
  if (overrides && Object.keys(overrides).length > 0)
    config.overrides = overrides;
  return config;
}

/**
 * Keeps a mapping when at least one library deviates from the Registry default.
 * A mapping that only repeats defaults is equivalent to no override and is
 * removed so "default" and "user override" stay distinguishable.
 */
function normalizedMapping(
  icon: ComponentIcon | undefined,
  mapping: IconLibraries | undefined
): IconLibraries | undefined {
  if (!mapping) return undefined;
  const entries = Object.entries(mapping).filter(
    ([library, exportName]) =>
      Object.hasOwn(ICON_LIBS, library) && !!exportName
  );
  if (entries.length === 0) return undefined;
  if (
    icon &&
    entries.every(
      ([library, exportName]) =>
        exportName === icon.libraries[library as IconLib]
    )
  )
    return undefined;
  return Object.fromEntries(entries) as IconLibraries;
}

export function overridesAfterSet(
  overrides: IconOverrides | undefined,
  slug: string,
  iconName: string,
  mapping: IconLibraries | undefined
): IconOverrides | undefined {
  const icon = componentIcons(slug).find((entry) => entry.name === iconName);
  const nextMapping = normalizedMapping(icon, mapping);
  const next: IconOverrides = { ...(overrides ?? {}) };
  const currentComponent = { ...(next[slug] ?? {}) };
  if (nextMapping) currentComponent[iconName] = nextMapping;
  else delete currentComponent[iconName];

  if (Object.keys(currentComponent).length > 0) {
    next[slug] = currentComponent;
  } else {
    delete next[slug];
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

export function overridesAfterRemovingComponent(
  overrides: IconOverrides | undefined,
  slug: string
): IconOverrides | undefined {
  if (!overrides || !Object.hasOwn(overrides, slug)) return overrides;
  const next = { ...overrides };
  delete next[slug];
  return Object.keys(next).length > 0 ? next : undefined;
}

function withIconOverrides(
  preset: RegistryPreset,
  nextOverrides: IconOverrides | undefined
): RegistryPreset {
  const currentIcons = preset.recommendations?.icons;
  const library = iconLibraryOf(preset);
  const nextIcons: IconConfig = { library };
  if (nextOverrides && Object.keys(nextOverrides).length > 0)
    nextIcons.overrides = nextOverrides;
  return {
    ...preset,
    recommendations: {
      ...preset.recommendations,
      icons: nextIcons,
    },
  };
}

export function setIconOverrideInPreset(
  preset: RegistryPreset,
  slug: string,
  iconName: string,
  mapping: IconLibraries | undefined
): RegistryPreset {
  const current = preset.recommendations?.icons?.overrides;
  const nextOverrides = overridesAfterSet(current, slug, iconName, mapping);
  if (nextOverrides === current) return preset;
  return withIconOverrides(preset, nextOverrides);
}

export function resetComponentIconOverridesInPreset(
  preset: RegistryPreset,
  slug: string
): RegistryPreset {
  const current = preset.recommendations?.icons?.overrides;
  const nextOverrides = overridesAfterRemovingComponent(current, slug);
  if (nextOverrides === current) return preset;
  return withIconOverrides(preset, nextOverrides);
}

export function switchIconLibraryInPreset(
  preset: RegistryPreset,
  targetLibrary: IconLib
): { preset: RegistryPreset; warnings: string[] } {
  const currentLibrary = iconLibraryOf(preset);
  if (!Object.hasOwn(ICON_LIBS, targetLibrary)) {
    return {
      preset,
      warnings: [`Unknown icon library "${String(targetLibrary)}".`],
    };
  }
  if (currentLibrary === targetLibrary)
    return { preset, warnings: [] };

  const iconsByComponent = Object.fromEntries(
    Object.entries(registryComponentsWithIcons).map(([id, item]) => [
      id,
      item.icons ?? [],
    ])
  );
  const converted = convertIconOverrides(
    preset.recommendations?.icons?.overrides,
    targetLibrary,
    iconsByComponent
  );
  const warnings = [
    ...missingIconLibraryWarnings(targetLibrary, iconsByComponent),
    ...converted.warnings,
  ];

  // Remove overrides that became identical to the Registry defaults, but never
  // drop a mapping that still carries a real user choice.
  const cleaned: IconOverrides = {};
  for (const [slug, icons] of Object.entries(converted.overrides)) {
    const nextIcons: Record<string, IconLibraries> = {};
    for (const [iconName, mapping] of Object.entries(icons)) {
      const icon = componentIcons(slug).find((entry) => entry.name === iconName);
      const normalized = normalizedMapping(icon, mapping);
      if (normalized) nextIcons[iconName] = normalized;
    }
    if (Object.keys(nextIcons).length > 0) cleaned[slug] = nextIcons;
  }

  const nextIcons: IconConfig = { library: targetLibrary };
  if (Object.keys(cleaned).length > 0) nextIcons.overrides = cleaned;
  return {
    preset: {
      ...preset,
      recommendations: {
        ...preset.recommendations,
        icons: nextIcons,
      },
    },
    warnings,
  };
}
