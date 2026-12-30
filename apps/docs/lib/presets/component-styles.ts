import type { PresetComponentCustomization, RegistryPreset } from "@rlzee/registry";
import { capabilitiesOf, partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import { cn } from "@rlzee/ui/lib/cn";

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

/** Same class ordering as an installed preset: base, variants, then caller layout. */
export function showcasePartClass(preset: RegistryPreset, component: string, part = "Root", selectedVariants: Record<string, string> = {}) {
  const edit = preset.components?.[component];
  if (!edit) return undefined;
  const axes = capabilitiesOf(component)?.variants;
  return cn(
    edit.partClasses?.[part] ?? edit.baseClasses?.[part],
    ...Object.entries(edit.variants ?? {}).map(([axis, values]) => {
      const selected = selectedVariants[axis] ?? edit.defaultVariants?.[axis] ?? axes?.find(({ name }) => name === axis)?.default;
      const option = values.find(({ value }) => value === selected);
      return option?.partClasses?.[part] ?? option?.classes;
    })
  );
}
