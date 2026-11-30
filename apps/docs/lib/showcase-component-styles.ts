import type { PresetComponentCustomization, RegistryPreset } from "@rlz/registry";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { cn } from "@rlz/ui/lib/cn";

/**
 * Author ordinary Creator part overrides, retaining the component's existing
 * structure and behavior. Unknown/new parts are deliberately not supported.
 */
export function showcaseComponentStyles(
  overrides: Record<string, Record<string, string>>
): Record<string, PresetComponentCustomization> {
  return Object.fromEntries(Object.entries(overrides).map(([id, styles]) => {
    const parts = partsOf(id);
    return [id, {
      partClasses: Object.fromEntries(Object.entries(styles).map(([name, classes]) => {
        const original = parts.find((part) => part.name === name);
        if (!original) throw new Error(`Unknown existing part: ${id}.${name}`);
        return [name, cn(original.classes, classes)];
      })),
    }];
  }));
}

/** Same class ordering as an installed preset: part styles, then caller layout. */
export function showcasePartClass(preset: RegistryPreset, component: string, part = "Root") {
  return preset.components?.[component]?.partClasses?.[part];
}
