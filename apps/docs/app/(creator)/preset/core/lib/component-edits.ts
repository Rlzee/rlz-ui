import type {
  ComponentCapabilities,
  ComponentVariant,
  PresetComponentCustomization,
  PresetVariantValue,
} from "@rlzee/registry";

// The panel needs the same shape everywhere: an option carries its name and,
// once the Creator touched it, its own classes.
export type VariantOption = PresetVariantValue;

/** Imported presets can introduce axes that are not in the native manifest. */
export function currentVariantAxes(
  capabilities: ComponentCapabilities | undefined,
  edit?: PresetComponentCustomization
): ComponentVariant[] {
  const native = capabilities?.variants ?? [];
  const names = new Set(native.map((axis) => axis.name));
  const defaultAxis = names.has("appearance") ? "appearance" : "variant";
  const custom = new Set([...Object.keys(edit?.variants ?? {}), defaultAxis]);
  return [
    ...native,
    ...[...custom]
      .filter((name) => !names.has(name))
      .map((name) => ({ name, values: [] })),
  ];
}

// Drafts saved before class editing stored plain strings, so both shapes are
// accepted on read and normalised to options.
function toOptions(
  list: (VariantOption | string)[] | undefined
): VariantOption[] {
  return (list ?? []).map((item) =>
    typeof item === "string" ? { value: item } : item
  );
}

// The option list an axis actually offers: the Creator's edited list when it
// has one (renamed / added / removed / restyled values), otherwise the values
// declared in the registry manifest. An explicit empty list disables the axis.
export function currentVariantOptions(
  axis: ComponentVariant,
  edit?: PresetComponentCustomization
): VariantOption[] {
  const override = toOptions(edit?.variants?.[axis.name]);

  return edit?.variants?.[axis.name] !== undefined
    ? override
    : axis.values.map((value) => ({ value }));
}

// Resolve the value a control should show for a variant axis (variant, size).
// Order: explicit Creator edit -> declared default -> first available value.
// A value that is no longer in the list is skipped, so renaming or deleting
// never leaves the axis pointing at something that does not exist.
export function currentVariantValue(
  axis: ComponentVariant,
  edit?: PresetComponentCustomization
): string {
  const options = currentVariantOptions(axis, edit);
  const chosen = edit?.defaultVariants?.[axis.name] ?? edit?.props?.[axis.name];

  if (chosen && options.some((option) => option.value === chosen)) {
    return chosen;
  }

  if (axis.default && options.some((option) => option.value === axis.default)) {
    return axis.default;
  }

  return options[0]?.value ?? "";
}

/** The installed default, not a legacy preview-only prop selection. */
export function defaultVariantValue(axis: ComponentVariant, edit?: PresetComponentCustomization): string {
  return currentVariantValue(axis, { variants: edit?.variants, defaultVariants: edit?.defaultVariants });
}

// The value an axis applies right now, together with the classes the Creator
// gave it. Shared by the panel and the playground so both show the same thing:
// a value that was renamed or added never falls back to another one.
export function currentAppliedVariant(
  axis: ComponentVariant,
  edit?: PresetComponentCustomization
): VariantOption {
  const value = currentVariantValue(axis, edit);

  return (
    currentVariantOptions(axis, edit).find(
      (option) => option.value === value
    ) ?? { value }
  );
}

// Writes the classes of one class editor back onto a value: `part` undefined is
// the component itself (`classes`), else the entry of that part's record. An
// `undefined` value removes it, and an emptied record is dropped so a preset
// that reset everything stays as lean as it was before the edit.
export function withVariantClasses(
  option: VariantOption,
  part: string | undefined,
  classes: string | undefined
): VariantOption {
  if (part === undefined) {
    return { ...option, classes };
  }

  const next: Record<string, string> = { ...option.partClasses };

  if (classes === undefined) {
    delete next[part];
  } else {
    next[part] = classes;
  }

  return {
    ...option,
    // `Root` is the component's own box, which a whole-value `classes` override
    // used to stand for. Now that Root has its own entry, writing it supersedes
    // (and drops) that legacy field; the other parts never touch it.
    classes: part === "Root" ? undefined : option.classes,
    partClasses: Object.keys(next).length > 0 ? next : undefined,
  };
}

// Booleans are stored as "true"/"false" strings (the props record is
// string|null). When untouched we default them ON: the pilot boolean props
// (dialog backdrop / showCloseButton / backdropBlur) all render a sensible
// popup this way. This is a control value, not an installed prop default.
// The source preview passes explicitly edited values to their consuming parts.
export function currentBool(
  key: string,
  edit?: PresetComponentCustomization
): boolean {
  const value = edit?.props?.[key];

  return value === undefined || value === null ? true : value === "true";
}

// `variant` -> "Variant", `backdropBlur` -> "Backdrop Blur".
export function titleCase(value: string) {
  const spaced = value.replace(/([a-z])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// One-line "what is applied" summary shown under the live demo, mirroring the
// prototype: "Variant: outline - Size: md".
export function describeEdits(
  capabilities: ComponentCapabilities,
  edit?: PresetComponentCustomization
): string {
  const bits: string[] = [];

  capabilities.variants?.forEach((axis) => {
    bits.push(`${titleCase(axis.name)}: ${currentVariantValue(axis, edit)}`);
  });

  return bits.join(" - ");
}
