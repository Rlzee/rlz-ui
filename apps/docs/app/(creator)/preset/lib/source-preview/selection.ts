import type { PresetComponentCustomization } from "@rlz/registry";
import { capabilitiesOf } from "@rlz/ui/registry/resolve-capabilities";
import { currentVariantOptions, currentVariantValue, titleCase } from "../component-edits";
import type {
  SourcePreviewSelection,
  SourcePreviewSelectionDefinition,
} from "./types";

export function previewSelectionDefinition(
  slug: string,
  edit?: PresetComponentCustomization
): SourcePreviewSelectionDefinition {
  const capabilities = capabilitiesOf(slug);
  return {
    axes: Object.fromEntries(
      (capabilities?.variants ?? []).filter((axis) => edit?.variants?.[axis.name]?.length !== 0).map((axis) => [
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
    variantScenarios: (capabilities?.variants ?? []).flatMap((axis) =>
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
  for (const axis of capabilities?.variants ?? []) {
    if (edit?.variants?.[axis.name]?.length === 0) continue;
    const value = currentVariantValue(axis, edit);
    selected[axis.name] = typedVariantValue(axis.values, value);
  }
  return selected;
}

function typedVariantValue(values: string[], value: string): string | boolean | number {
  if (values.every((value) => value === "true" || value === "false")) {
    return value === "true";
  }
  if (values.length && values.every((value) => value.trim() !== "" && Number.isFinite(Number(value)))) {
    return Number(value);
  }
  return value;
}
