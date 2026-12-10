import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { appearanceFields, setAppearanceValue } from "./appearance";
import { cn } from "@rlz/ui/lib/cn";
import {
  editGroupParts,
  restoreGroupProperty,
  validGroupMembers,
  type ComponentEdits,
  type GroupMember,
} from "./style-groups";

export const SIMPLE_TARGETS = [
  { component: "button", part: "Root", label: "Buttons" },
  { component: "input", part: "Root", label: "Inputs" },
  { component: "textarea", part: "Root", label: "Text areas" },
  { component: "select", part: "Trigger", label: "Selects" },
  { component: "card", part: "Root", label: "Cards" },
  { component: "dialog", part: "Popup", label: "Dialogs" },
  { component: "popover", part: "Popup", label: "Popovers" },
  { component: "menu", part: "Popup", label: "Menus" },
] as const;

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
];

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
    return appearanceFields(classes).find((field) => field.prefix === prefix)
      ?.value;
  });
  if (!values.length) return undefined;
  return values.every((value) => value === values[0]) ? values[0] : undefined;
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
  const precise = simplePreciseValue(property, value);
  if (
    !property.options.some((option) => option[0] === value) &&
    (precise === null || simplePreciseToken(property, precise) !== value)
  )
    return edits;
  return editGroupParts(edits, members, (classes) =>
    cn(setAppearanceValue(classes, prefix, value))
  );
}

export function resetSimpleProperty(
  edits: ComponentEdits,
  members: GroupMember[],
  prefix: string
) {
  if (!SIMPLE_PROPERTIES.some((property) => property.prefix === prefix))
    return edits;
  return editGroupParts(edits, members, (current, original) =>
    restoreGroupProperty(current, original, prefix)
  );
}
