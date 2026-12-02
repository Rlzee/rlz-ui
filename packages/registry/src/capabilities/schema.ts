import { z } from "zod";

// A single selectable value of a capability (variant option, part name...).
// `label` is an optional display hint; when omitted the value itself is shown.
export const ComponentCapabilityValueSchema = z.object({
  value: z.string(),
  label: z.string().optional(),
});

// A named axis the component exposes, e.g. `variant` or `size`. `values` are
// the options that already exist in the design system; `customizable` marks
// the axes meant to grow with brand-new values. The Creator can rename, add and
// remove values on any axis, so this flag is a hint about intent, not a gate.
// `parts` names the compound parts one value restyles at once (a dialog variant
// drives Popup, Header and Footer): the axes without it style a single element.
export const ComponentVariantSchema = z.object({
  name: z.string(),
  values: z.array(z.string()),
  default: z.string().optional(),
  customizable: z.boolean().optional(),
  parts: z.array(z.string()).optional(),
});

// Everything the Creator needs to auto-build a PropertiesPanel for a
// component. Every group is optional: a section only renders when present, so
// a component without variants never shows a Variants block.
export const ComponentCapabilitiesSchema = z.object({
  variants: z.array(ComponentVariantSchema).optional(),
  parts: z.array(z.string()).optional(),
  // Props worth surfacing as an always-available Creator adjustment (e.g.
  // booleans such as `backdrop`, `showCloseButton`), separate from the
  // structural `variants`/`parts` they accompany.
  editableProperties: z.array(z.string()).optional(),
});

// What source detection already knows about a component, minus the groups the
// Creator is not allowed to show. One name per group: a variant axis, a part or
// a prop.
export const ComponentCapabilityExclusionsSchema = z.object({
  variants: z.array(z.string()).optional(),
  parts: z.array(z.string()).optional(),
  editableProperties: z.array(z.string()).optional(),
});

// A patch of one detected variant axis. Every field but `name` is optional, so
// declaring an intent (`customizable`) never means re-typing the values the
// component already exposes: they keep coming from detection.
export const ComponentVariantPatchSchema = z.object({
  name: z.string(),
  values: z.array(z.string()).optional(),
  default: z.string().optional(),
  customizable: z.boolean().optional(),
  parts: z.array(z.string()).optional(),
});

// The hand-written half of a component's capabilities. Capabilities are
// detected from the component sources, so this only carries what detection
// cannot know (labels, intent) and what must be hidden (`exclude`). Adding a
// component therefore needs no entry at all. `exclude: true` disables all
// customization, including capabilities discovered in future detection passes.
export const ComponentCapabilitiesOverrideSchema = z.object({
  exclude: z.union([z.literal(true), ComponentCapabilityExclusionsSchema]).optional(),
  variants: z.array(ComponentVariantPatchSchema).optional(),
  parts: z.array(z.string()).optional(),
  editableProperties: z.array(z.string()).optional(),
});

// One value of a variant axis as the Creator stores it: its name plus the
// classes that define it. `classes` is only written when the Creator changed
// them, so a value keeps inheriting the design system's own classes by default.
// `partClasses` does the same per part of a compound axis (keyed by the part
// names the axis declares), so each part of a value can be restyled on its own.
export const PresetVariantValueSchema = z.object({
  value: z.string(),
  classes: z.string().optional(),
  partClasses: z.record(z.string(), z.string()).optional(),
});

// Per-component edits captured in the Creator and serialized into a preset.
export const PresetComponentCustomizationSchema = z.object({
  // Installed defaults, distinct from preview-only prop selections.
  defaultVariants: z.record(z.string(), z.string()).optional(),
  // Legacy alias for partClasses, retained for older Creator drafts.
  baseClasses: z.record(z.string(), z.string().optional()).optional(),
  // Chosen value per variant axis, e.g. { variant: "outline", size: "sm" }.
  props: z.record(z.string(), z.union([z.string(), z.null()])).optional(),
  // Full option list per variant axis, keyed by axis name, in display order.
  // Written by the Creator as soon as a value is renamed, added, removed or
  // restyled: the registry manifest keeps the design system's built-in values
  // untouched, and this override becomes the authoritative list for the axis.
  // An explicit empty list disables that axis.
  variants: z.record(z.string(), z.array(PresetVariantValueSchema)).optional(),
  // Classes the Creator gave one box of the component, keyed by part name: `Root`
  // for the component itself, then the parts it exports (`Header`, `Popup`...).
  // They stand for the classes that part was authored with, whatever variant is
  // picked - these replace its CVA base when present, or its static element classes.
  // A variant restyles one value, a part restyles the box itself. An entry
  // set to nothing is a part reset to what the design system ships, and drops out of
  // the preset rather than being stored as a copy of it.
  partClasses: z.record(z.string(), z.string().optional()).optional(),
});
