import { atom } from "jotai";
import {
  componentEditsAtom,
  presetBuilderAtom,
} from "@creator/core/state/preset-builder";
import { defaultPreset } from "@rlz/ui/styles/presets";
import {
  applySimpleProperty,
  resetSimpleProperty,
} from "@creator/features/components/lib/simple-properties";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import type { GroupMember } from "@creator/features/style-groups/lib/style-groups";
import {
  applyVisualStyle,
  visualStyle,
  typographyMembers,
  resetSurfaceBorders,
  surfaceBordersAreOriginal,
  type VisualStyleAction,
} from "../lib/style-recipes";

export const applyVisualStyleAtom = atom(
  null,
  (get, set, members: GroupMember[], action: VisualStyleAction) => {
    const style = visualStyle(action);
    if (!style) return;
    const current = get(componentEditsAtom);
    const next = applyVisualStyle(current, members, action);
    if (JSON.stringify(next) === JSON.stringify(current)) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: `${style.label} ${action.kind} applied`,
      detail: `${members.length} selected parts`,
    });
    set(componentEditsAtom, next);
  }
);

export const applyTypographyScaleAtom = atom(
  null,
  (get, set, scale: string) => {
    const sizes: Record<string, [string, string]> = {
      small: ["xs", "base"],
      regular: ["sm", "lg"],
      large: ["base", "xl"],
    };
    const size = sizes[scale];
    if (!size) return;
    const current = get(componentEditsAtom);
    const body = applySimpleProperty(
      current,
      typographyMembers("body"),
      "text",
      size[0]
    );
    const next = applySimpleProperty(
      body,
      typographyMembers("heading"),
      "text",
      size[1]
    );
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Font scale updated",
      detail: scale,
    });
    set(componentEditsAtom, next);
  }
);

/** Restore heterogeneous native sizes together, as one undoable action. */
export const resetTypographyScaleAtom = atom(null, (get, set) => {
  const current = get(componentEditsAtom);
  const next = resetSimpleProperty(
    current,
    [...typographyMembers("body"), ...typographyMembers("heading")],
    "text"
  );
  if (JSON.stringify(current) === JSON.stringify(next)) return;
  set(creatorHistoryActionAtom, {
    kind: "component",
    title: "Font scale restored",
    detail: "Original component sizes",
  });
  set(componentEditsAtom, next);
});

export const resetGeometryAtom = atom(null, (get, set) => {
  const preset = get(presetBuilderAtom);
  const radius = defaultPreset.base.layout.radius;
  if (preset.base.layout.radius === radius) return;
  set(creatorHistoryActionAtom, {
    kind: "base",
    title: "Corner radius restored",
    detail: "Original geometry",
  });
  set(presetBuilderAtom, {
    ...preset,
    base: {
      ...preset.base,
      layout: { ...preset.base.layout, radius },
    },
  });
});

export const resetSurfaceBordersAtom = atom(null, (get, set) => {
  const current = get(componentEditsAtom);
  if (surfaceBordersAreOriginal(current)) return;
  const next = resetSurfaceBorders(current);
  set(creatorHistoryActionAtom, {
    kind: "component",
    title: "Surface borders restored",
    detail: "Original borders and dark rings",
  });
  set(componentEditsAtom, next);
});
