import type { PresetComponentCustomization } from "@rlzee/registry";
import type { SourceFile } from "ts-morph";
import { flattenEmptyCvas } from "./remove-axis";
import { removeDependencyAxes } from "./dependency-axes";
import {
  applyPresetPartClasses,
  applyPresetVariantClasses,
} from "./update-classes";

export { applyPresetPartClasses, applyPresetVariantClasses };
export { updateIcons } from "./icons";
export type { UpdateIconsOptions } from "./icons";

/** Source-only preset engine. No CLI, framework, filesystem or Creator behavior. */
export function transformPresetComponent(
  source: SourceFile,
  componentId: string,
  customization?: PresetComponentCustomization,
  componentEdits: Record<string, PresetComponentCustomization | undefined> = {}
) {
  removeDependencyAxes(source, componentEdits);
  const result = {
    variants: applyPresetVariantClasses(
      source,
      componentId,
      customization?.variants,
      customization?.props,
      customization?.defaultVariants
    ),
    parts: applyPresetPartClasses(source, componentId, {
      ...customization?.baseClasses,
      ...customization?.partClasses,
    }),
  };
  if (
    Object.values(customization?.variants ?? {}).some(
      (values) => !values.length
    )
  )
    result.variants.push(...flattenEmptyCvas(source));
  return result;
}
