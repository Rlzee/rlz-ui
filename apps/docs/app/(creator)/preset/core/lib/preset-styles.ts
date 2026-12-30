import type {
  PresetComponentCustomization,
} from "@rlzee/registry";

import { capabilitiesOf, partsOf } from "@rlzee/ui/registry/resolve-capabilities";

import { currentAppliedVariant } from "./component-edits";
import { variantClassSections } from "./variant-classes";

export { safe, presetVariables, fontFamily } from "@/lib/preset-variables";

/**
 * One class replacement to perform on the demos: the elements of `slot` that carry
 * the built-in classes lose them and take the Creator's own.
 *
 * `remove` is what the design system ships there, which is also how the element is
 * recognised: a variant value only owns the elements drawn with its classes, so the
 * other variants of the same demo are left alone. A part is the opposite case -
 * `wholeSlot` - since every element of that slot IS that part, and the edit is on
 * the box itself rather than on one of its values.
 */
export type PreviewPatch = {
  slot: string;
  remove: string[];
  add: string[];
  wholeSlot?: boolean;
};

export function previewPatches(
  edits: Record<string, PresetComponentCustomization>
): PreviewPatch[] {
  const patches: PreviewPatch[] = [];

  for (const [slug, edit] of Object.entries(edits)) {
    const capabilities = capabilitiesOf(slug);

    for (const axis of capabilities?.variants ?? []) {
      // Only the value in effect is worth applying: the others are not shown.
      const option = currentAppliedVariant(axis, edit);

      for (const section of variantClassSections(slug, axis, option)) {
        if (section.override === undefined) continue;

        patches.push({
          slot: section.slot,
          remove: tokensOf(section.builtIn),
          add: tokensOf(section.override),
        });
      }
    }

    for (const part of partsOf(slug)) {
      const override = edit.partClasses?.[part.name];

      if (override === undefined) continue;

      const remove = tokensOf(part.classes);
      const add = tokensOf(override);

      // Nothing authored and nothing written: the part draws what it always drew.
      if (remove.length === 0 && add.length === 0) continue;

      patches.push({ slot: part.slot, remove, add, wholeSlot: true });
    }
  }

  return patches;
}

// Splits a class string into the individual tokens a patch removes or adds.
function tokensOf(classes: string | undefined) {
  return (classes ?? "").split(/\s+/).filter(Boolean);
}
