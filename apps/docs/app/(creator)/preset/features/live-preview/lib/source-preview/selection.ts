import type { PresetComponentCustomization } from "@rlzee/registry";
import { capabilitiesOf } from "@rlzee/ui/registry/resolve-capabilities";
import { currentVariantAxes, currentVariantOptions, currentVariantValue, titleCase } from "@creator/core/lib/component-edits";
import type {
  SourcePreviewSelection,
  SourcePreviewSelectionDefinition,
} from "./types";

export function previewSelectionDefinition(
  slug: string,
  edit?: PresetComponentCustomization
): SourcePreviewSelectionDefinition {
  const capabilities = capabilitiesOf(slug);
  const axes = currentVariantAxes(capabilities, edit);
  return {
    axes: Object.fromEntries(
      axes.filter((axis) => currentVariantOptions(axis, edit).length > 0).map((axis) => [
        axis.name,
        [
          ...new Set([
            ...axis.values,
            ...(edit?.variants?.[axis.name] ?? []).map(({ value }) => value),
          ]),
        ],
      ])
    ),
    props: capabilities?.editableProperties ?? [],
    variantScenarios: axes.flatMap((axis) =>
      currentVariantOptions(axis, edit)
        .map(({ value }) => ({
          axis: axis.name,
          value: typedVariantValue(axis.values, value),
          label: `${titleCase(axis.name)}: ${value}`,
        }))
    ),
  };
}

export function previewSelection(
  slug: string,
  edit?: PresetComponentCustomization
): SourcePreviewSelection {
  const capabilities = capabilitiesOf(slug);
  const selected: SourcePreviewSelection = {};
  for (const name of capabilities?.editableProperties ?? []) {
    const value = edit?.props?.[name];
    if (typeof value === "string")
      selected[name] =
        value === "true" ? true : value === "false" ? false : value;
  }
  for (const axis of currentVariantAxes(capabilities, edit)) {
    if (currentVariantOptions(axis, edit).length === 0) continue;
    const value = currentVariantValue(axis, edit);
    selected[axis.name] = typedVariantValue(axis.values, value);
  }
  return selected;
}

function typedVariantValue(values: string[], value: string): string | boolean | number {
  if (values.length && values.every((value) => value === "true" || value === "false")) {
    return value === "true";
  }
  if (values.length && values.every((value) => value.trim() !== "" && Number.isFinite(Number(value)))) {
    return Number(value);
  }
  return value;
}
