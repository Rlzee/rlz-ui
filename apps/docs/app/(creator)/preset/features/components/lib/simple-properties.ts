import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import {
  appearanceFields,
  setAppearanceValue,
  splitClasses,
} from "@creator/core/lib/appearance";
import { cn } from "@rlzee/ui/lib/cn";
import {
  editGroupParts,
  restoreGroupProperty,
  validGroupMembers,
  type ComponentEdits,
  type GroupMember,
} from "@creator/features/style-groups/lib/style-groups";

const targetDefinitions = [
  ["button", "Root", "Buttons", "Controls", "control"],
  ["input", "Root", "Inputs", "Controls", "control"],
  ["textarea", "Root", "Text areas", "Controls", "control"],
  ["select", "Trigger", "Selects", "Controls", "control"],
  ["card", "Root", "Cards", "Surfaces", "surface"],
  ["dialog", "Popup", "Dialogs", "Surfaces", "surface"],
  ["popover", "Popup", "Popovers", "Surfaces", "surface"],
  ["menu", "Popup", "Menus", "Surfaces", "surface"],
  ["toggle", "Root", "Toggles", "Controls", "control"],
  ["combobox", "Input", "Comboboxes", "Controls", "control"],
  ["autocomplete", "Input", "Autocomplete", "Controls", "control"],
  ["alert-dialog", "Popup", "Alert dialogs", "Surfaces", "surface"],
  ["command", "Popup", "Commands", "Surfaces", "surface"],
  ["tooltip", "Popup", "Tooltips", "Surfaces", "surface"],
  ["checkbox", "Root", "Checkboxes", "Selection", "selection"],
  ["radio-group", "Root", "Radio buttons", "Selection", "selection"],
  ["switch", "Root", "Switches", "Selection", "selection"],
  ["progress", "Track", "Progress", "Indicators", "indicator"],
  ["badge", "Root", "Badges", "Indicators", "inline"],
  ["slider", "Track", "Sliders", "Indicators", "indicator"],
  ["tabs", "Tab", "Tabs", "Navigation", "control"],
  ["breadcrumb", "Link", "Breadcrumbs", "Navigation", "inline"],
  ["pagination", "Link", "Pagination", "Navigation", "control"],
  ["accordion", "Trigger", "Accordions", "Disclosure", "control"],
  ["collapsible", "Trigger", "Collapsibles", "Disclosure", "control"],
] as const;

// Resolve actual parts from the registry; never expose fictional editable parts.
export const SIMPLE_TARGETS = targetDefinitions.flatMap(
  ([component, preferred, label, family, kind]) => {
    const parts = partsOf(component);
    const part = parts.find(({ name }) => name === preferred);
    return part ? [{ component, part: part.name, label, family, kind }] : [];
  }
);

export type SimpleProperty = {
  prefix: string;
  label: string;
  group: "Layout" | "Shape & effects" | "Typography";
  options: readonly (readonly [string, string])[];
  precise?: { unit: "px" | "em" | "%"; min: number; max: number; step: number };
};

const pixels = { unit: "px", min: 0, max: 512, step: 1 } as const;
export const SIMPLE_PROPERTIES: SimpleProperty[] = [
  {
    prefix: "min-w",
    label: "Minimum width",
    group: "Layout",
    precise: pixels,
    options: [
      ["0", "None"],
      ["full", "Fill available space"],
    ],
  },
  {
    prefix: "max-w",
    label: "Maximum width",
    group: "Layout",
    precise: { ...pixels, max: 1600 },
    options: [
      ["none", "Unlimited"],
      ["full", "Available space"],
      ["sm", "Small"],
      ["lg", "Large"],
    ],
  },
  {
    prefix: "items",
    label: "Item alignment",
    group: "Layout",
    options: [
      ["start", "Start"],
      ["center", "Center"],
      ["end", "End"],
      ["stretch", "Stretch"],
    ],
  },
  {
    prefix: "justify",
    label: "Content alignment",
    group: "Layout",
    options: [
      ["start", "Start"],
      ["center", "Center"],
      ["end", "End"],
      ["between", "Spread"],
    ],
  },
  {
    prefix: "rounded",
    label: "Corners",
    group: "Shape & effects",
    precise: { ...pixels, max: 128 },
    options: [
      ["none", "Square"],
      ["sm", "Subtle"],
      ["md", "Soft"],
      ["xl", "Round"],
      ["full", "Pill"],
    ],
  },
  {
    prefix: "px",
    label: "Horizontal padding",
    group: "Layout",
    precise: pixels,
    options: [
      ["2", "Tight"],
      ["3", "Small"],
      ["4", "Medium"],
      ["6", "Large"],
      ["8", "Extra large"],
    ],
  },
  {
    prefix: "py",
    label: "Vertical padding",
    group: "Layout",
    precise: pixels,
    options: [
      ["1", "Tight"],
      ["2", "Small"],
      ["3", "Medium"],
      ["4", "Large"],
      ["6", "Extra large"],
    ],
  },
  {
    prefix: "gap",
    label: "Space between items",
    group: "Layout",
    precise: pixels,
    options: [
      ["0", "None"],
      ["1", "Tight"],
      ["2", "Small"],
      ["4", "Medium"],
      ["6", "Large"],
    ],
  },
  {
    prefix: "shadow",
    label: "Elevation",
    group: "Shape & effects",
    options: [
      ["none", "Flat"],
      ["sm", "Subtle"],
      ["md", "Raised"],
      ["lg", "Floating"],
    ],
  },
  {
    prefix: "w",
    label: "Width",
    group: "Layout",
    precise: { ...pixels, max: 1600 },
    options: [
      ["auto", "Automatic"],
      ["full", "Fill available space"],
      ["fit", "Fit content"],
    ],
  },
  {
    prefix: "h",
    label: "Height",
    group: "Layout",
    precise: { ...pixels, max: 1200 },
    options: [
      ["auto", "Automatic"],
      ["full", "Fill available space"],
    ],
  },
  {
    prefix: "border",
    label: "Border thickness",
    group: "Shape & effects",
    precise: { ...pixels, max: 16 },
    options: [
      ["0", "None"],
      ["1", "Thin"],
      ["2", "Medium"],
      ["4", "Thick"],
    ],
  },
  {
    prefix: "border-style",
    label: "Border style",
    group: "Shape & effects",
    options: [
      ["solid", "Solid"],
      ["dashed", "Dashed"],
      ["dotted", "Dotted"],
      ["double", "Double"],
    ],
  },
  {
    prefix: "opacity",
    label: "Opacity",
    group: "Shape & effects",
    precise: { unit: "%", min: 0, max: 100, step: 1 },
    options: [
      ["100", "Fully visible"],
      ["75", "Soft"],
      ["50", "Faded"],
      ["25", "Subtle"],
    ],
  },
  {
    prefix: "text",
    label: "Text size",
    group: "Typography",
    precise: { ...pixels, min: 8, max: 128 },
    options: [
      ["xs", "Extra small"],
      ["sm", "Small"],
      ["base", "Regular"],
      ["lg", "Large"],
      ["xl", "Extra large"],
      ["2xl", "Heading"],
    ],
  },
  {
    prefix: "font",
    label: "Text weight",
    group: "Typography",
    options: [
      ["normal", "Regular"],
      ["medium", "Medium"],
      ["semibold", "Semibold"],
      ["bold", "Bold"],
    ],
  },
  {
    prefix: "leading",
    label: "Line height",
    group: "Typography",
    precise: { unit: "em", min: 0.5, max: 3, step: 0.05 },
    options: [
      ["none", "Single"],
      ["tight", "Tight"],
      ["normal", "Regular"],
      ["relaxed", "Relaxed"],
      ["loose", "Airy"],
    ],
  },
  {
    prefix: "tracking",
    label: "Letter spacing",
    group: "Typography",
    precise: { unit: "em", min: -0.1, max: 0.5, step: 0.005 },
    options: [
      ["tighter", "Very tight"],
      ["tight", "Tight"],
      ["normal", "Regular"],
      ["wide", "Wide"],
      ["wider", "Very wide"],
    ],
  },
  {
    prefix: "text-align",
    label: "Text alignment",
    group: "Typography",
    options: [
      ["left", "Left"],
      ["center", "Center"],
      ["right", "Right"],
      ["justify", "Justified"],
    ],
  },
  {
    prefix: "case",
    label: "Capitalization",
    group: "Typography",
    options: [
      ["normal-case", "Original"],
      ["uppercase", "UPPERCASE"],
      ["lowercase", "lowercase"],
      ["capitalize", "Title Case"],
    ],
  },
];

export function simplePropertyCompatible(
  property: SimpleProperty,
  members: GroupMember[]
) {
  if (!["w", "h", "min-w", "max-w"].includes(property.prefix)) return true;
  const kinds = members.map(
    ({ component }) =>
      SIMPLE_TARGETS.find((target) => target.component === component)?.kind
  );
  return (
    kinds.length > 0 &&
    !kinds.some((kind) => !kind || kind === "inline" || kind === "selection") &&
    new Set(kinds).size === 1
  );
}

export function simplePreciseValue(property: SimpleProperty, value?: string) {
  if (!property.precise || value === undefined) return null;
  const raw =
    property.precise.unit === "%"
      ? value
      : value.match(
          new RegExp(`^\\[(-?\\d+(?:\\.\\d+)?)${property.precise.unit}\\]$`)
        )?.[1];
  return raw !== undefined && Number.isFinite(Number(raw)) ? Number(raw) : null;
}

export function simplePreciseToken(property: SimpleProperty, value: number) {
  const settings = property.precise;
  if (
    !settings ||
    !Number.isFinite(value) ||
    value < settings.min ||
    value > settings.max
  )
    return undefined;
  return settings.unit === "%" ? String(value) : `[${value}${settings.unit}]`;
}

export function simplePropertyValue(
  edits: ComponentEdits,
  members: GroupMember[],
  prefix: string
) {
  const values = validGroupMembers(members).map(({ component, part }) => {
    const classes =
      edits[component]?.partClasses?.[part] ??
      edits[component]?.baseClasses?.[part] ??
      partsOf(component).find((item) => item.name === part)!.classes;
    if (prefix === "case")
      return classes
        .split(/\s+/)
        .findLast((token) =>
          ["uppercase", "lowercase", "capitalize", "normal-case"].includes(
            token
          )
        );
    if (prefix === "family")
      return classes
        .split(/\s+/)
        .findLast((token) =>
          ["font-sans", "font-heading", "font-mono"].includes(token)
        )
        ?.slice(5);
    return appearanceFields(classes).find((field) => field.prefix === prefix)
      ?.value;
  });
  if (!values.length) return undefined;
  return values.every((value) => value === values[0]) ? values[0] : undefined;
}

/** Native values can differ between parts; Original is not a shared preset value. */
export function simplePropertyIsOriginal(
  edits: ComponentEdits,
  members: GroupMember[],
  prefix: string
) {
  const targets = validGroupMembers(members);
  return (
    targets.length > 0 &&
    targets.every(
      (member) =>
        simplePropertyValue(edits, [member], prefix) ===
        simplePropertyValue({}, [member], prefix)
    )
  );
}

/** Reuse the advanced editor's ordinary edits; there is no second design state. */
export function applySimpleProperty(
  edits: ComponentEdits,
  members: GroupMember[],
  prefix: string,
  value: string
) {
  const property = SIMPLE_PROPERTIES.find((item) => item.prefix === prefix);
  if (!property) return edits;
  if (!simplePropertyCompatible(property, members)) return edits;
  const precise = simplePreciseValue(property, value);
  if (
    !property.options.some((option) => option[0] === value) &&
    (precise === null || simplePreciseToken(property, precise) !== value)
  )
    return edits;
  return editGroupParts(edits, members, (classes) => {
    if (prefix === "case") return cn(classes, value);
    if (prefix === "family") return cn(classes, `font-${value}`);
    const updated = setAppearanceValue(classes, prefix, value);
    if (prefix !== "text") return cn(updated);
    // A text size carries a default line height: keep explicit leading
    // overrides after it so cn()/tailwind-merge does not drop them.
    const isLeading = (token: string) =>
      appearanceFields(token).some((field) => field.prefix === "leading");
    const tokens = splitClasses(updated);
    return cn(
      [
        ...tokens.filter((token) => !isLeading(token)),
        ...tokens.filter(isLeading),
      ].join(" ")
    );
  });
}

export function resetSimpleProperty(
  edits: ComponentEdits,
  members: GroupMember[],
  prefix: string
) {
  if (!SIMPLE_PROPERTIES.some((property) => property.prefix === prefix))
    return edits;
  if (prefix === "family") {
    const belongs = (token: string) =>
      ["font-sans", "font-heading", "font-mono"].includes(token);
    return editGroupParts(edits, members, (current, original) =>
      [
        ...current.split(/\s+/).filter((token) => !belongs(token)),
        ...original.split(/\s+/).filter(belongs),
      ].join(" ")
    );
  }
  return editGroupParts(edits, members, (current, original) =>
    prefix === "case"
      ? [
          ...current
            .split(/\s+/)
            .filter(
              (token) =>
                ![
                  "uppercase",
                  "lowercase",
                  "capitalize",
                  "normal-case",
                ].includes(token)
            ),
          ...original
            .split(/\s+/)
            .filter((token) =>
              ["uppercase", "lowercase", "capitalize", "normal-case"].includes(
                token
              )
            ),
        ].join(" ")
      : restoreGroupProperty(current, original, prefix)
  );
}
