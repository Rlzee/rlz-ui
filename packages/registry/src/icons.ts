import { z } from "zod";
import {
  equivalentCatalogIcon,
  iconCatalogImportKey,
  isKnownIconExport,
} from "./icon-catalog";

/**
 * Icon libraries the Registry metadata can map between. Each library key is the
 * name used in a component's `icons[].libraries` record; the package is what
 * source imports are rewritten to when a component is installed with that
 * library selected.
 */
export const ICON_LIBS = {
  lucide: {
    package: "lucide-react",
  },
  tabler: {
    package: "@tabler/icons-react",
  },
} as const;

export type IconLib = keyof typeof ICON_LIBS;

export const ICON_LIBRARY_KEYS = Object.keys(ICON_LIBS) as [
  IconLib,
  ...IconLib[],
];

export const IconLibrarySchema = z.enum(ICON_LIBRARY_KEYS);

/** Identifiers and export names must be non-empty strings, not blank labels. */
export const IconMetadataStringSchema = z
  .string()
  .min(1)
  .refine((value) => value.trim().length > 0, "Expected a non-empty string");

/**
 * Per-library exports for one semantic icon. A library may be omitted when no
 * safe equivalent is known, but an icon mapping must name at least one library.
 */
export const IconLibrariesSchema = z
  .partialRecord(IconLibrarySchema, IconMetadataStringSchema)
  .refine(
    (value) => Object.keys(value).length > 0,
    "Expected at least one icon library export"
  );

export type IconLibraries = z.infer<typeof IconLibrariesSchema>;

/**
 * User overrides keyed by component id, semantic icon name and library. They
 * live in the preset, separate from Registry metadata, so a user choice
 * survives a library switch and can always be reset.
 */
export const IconOverridesSchema = z.record(
  IconMetadataStringSchema,
  z.record(IconMetadataStringSchema, IconLibrariesSchema)
);

export type IconOverrides = z.infer<typeof IconOverridesSchema>;

/** Shared preset/preview icon configuration: target library and user overrides. */
export const IconConfigSchema = z.object({
  library: IconLibrarySchema,
  overrides: IconOverridesSchema.optional(),
});

export type IconConfig = z.infer<typeof IconConfigSchema>;

/** Structural shape of an icon declared by a Registry component. */
export type DeclaredIcon = {
  name: string;
  libraries: Partial<Record<IconLib, string>>;
};

export type ResolvedIcon = {
  exportName?: string;
  source: "default" | "override" | "missing";
  overridden: boolean;
  warning?: string;
};

export function getIconOverride(
  overrides: IconOverrides | undefined,
  componentId: string,
  iconName: string
): IconLibraries | undefined {
  if (!overrides || !Object.hasOwn(overrides, componentId)) return undefined;
  const component = overrides[componentId];
  if (!component || !Object.hasOwn(component, iconName)) return undefined;
  return component[iconName];
}

/**
 * Resolution order is explicit: a user override wins as a whole (no silent
 * fallback to the Registry default when its target library is missing), then
 * the Registry's declared library equivalent.
 */
export function resolveIcon(
  icon: DeclaredIcon,
  library: IconLib,
  override?: IconLibraries
): ResolvedIcon {
  if (override) {
    const exportName = override[library];
    if (!exportName) {
      return {
        source: "missing",
        overridden: true,
        warning: `Override for icon "${icon.name}" has no "${library}" export.`,
      };
    }
    if (!isKnownIconExport(library, exportName)) {
      return {
        source: "missing",
        overridden: true,
        warning: `Override for icon "${icon.name}" uses unknown "${library}" export "${exportName}".`,
      };
    }
    return { exportName, source: "override", overridden: true };
  }

  const exportName = icon.libraries[library];
  if (!exportName) {
    return {
      source: "missing",
      overridden: false,
      warning: `Icon "${icon.name}" has no "${library}" equivalent.`,
    };
  }
  return { exportName, source: "default", overridden: false };
}

/**
 * Converts a user-chosen export to another library. The component's declared
 * Registry mapping is trusted first (including special pairs such as
 * LoaderCircle -> IconLoader), then the verified catalog handles arbitrary
 * override icons. Undefined means no safe equivalent was found.
 */
export function convertIconExport(
  exportName: string,
  fromLibrary: IconLib,
  targetLibrary: IconLib,
  icon?: Pick<DeclaredIcon, "libraries">
): string | undefined {
  if (fromLibrary === targetLibrary) return exportName;
  if (
    icon?.libraries[fromLibrary] === exportName &&
    icon.libraries[targetLibrary]
  )
    return icon.libraries[targetLibrary];
  return equivalentCatalogIcon(fromLibrary, exportName, targetLibrary);
}

export type ConvertIconOverridesResult = {
  overrides: IconOverrides;
  warnings: string[];
};

/**
 * Resolves every override to the newly selected library, preserving existing
 * mappings and keeping the original override intact when no equivalent is
 * known. Never drops an override or invents a mapping.
 */
export function convertIconOverrides(
  overrides: IconOverrides | undefined,
  targetLibrary: IconLib,
  iconsByComponent: Record<string, readonly DeclaredIcon[] | undefined> = {}
): ConvertIconOverridesResult {
  const warnings: string[] = [];
  if (!overrides) return { overrides: {}, warnings };

  const converted: IconOverrides = {};
  for (const [componentId, icons] of Object.entries(overrides)) {
    const declared = iconsByComponent[componentId] ?? [];
    const nextComponent: Record<string, IconLibraries> = {};
    for (const [iconName, mappings] of Object.entries(icons)) {
      const nextMappings: IconLibraries = { ...mappings };
      if (!nextMappings[targetLibrary]) {
        const icon = declared.find((entry) => entry.name === iconName);
        let equivalent: string | undefined;
        for (const [sourceLibrary, exportName] of Object.entries(mappings)) {
          if (!Object.hasOwn(ICON_LIBS, sourceLibrary)) continue;
          const candidate = convertIconExport(
            exportName,
            sourceLibrary as IconLib,
            targetLibrary,
            icon
          );
          if (candidate) {
            equivalent = candidate;
            break;
          }
        }
        if (equivalent) nextMappings[targetLibrary] = equivalent;
        else
          warnings.push(
            `${componentId}: override for icon "${iconName}" has no verified "${targetLibrary}" equivalent; keeping the original override.`
          );
      }
      nextComponent[iconName] = nextMappings;
    }
    converted[componentId] = nextComponent;
  }
  return { overrides: converted, warnings };
}

/**
 * Lists Registry defaults that cannot be represented in `targetLibrary`.
 * Their source imports stay unchanged until the user resolves them or resets
 * the library, matching the conversion engine's warning behavior.
 */
export function missingIconLibraryWarnings(
  targetLibrary: IconLib,
  iconsByComponent: Record<string, readonly DeclaredIcon[] | undefined>
): string[] {
  const warnings: string[] = [];
  for (const [componentId, icons] of Object.entries(iconsByComponent)) {
    for (const icon of icons ?? []) {
      if (!icon.libraries[targetLibrary])
        warnings.push(
          `${componentId}: icon "${icon.name}" has no "${targetLibrary}" equivalent; its original import is preserved.`
        );
    }
  }
  return warnings;
}

export {
  equivalentCatalogIcon,
  iconCatalogImportKey,
  isKnownIconExport,
};
export { ICON_CATALOG_NAMES } from "./icon-catalog";
