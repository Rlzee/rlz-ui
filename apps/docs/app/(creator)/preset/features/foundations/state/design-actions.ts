import { atom } from "jotai";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { applySimpleProperty } from "@creator/features/components/lib/simple-properties";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import type { GroupMember } from "@creator/features/style-groups/lib/style-groups";
import {
  applyVisualStyle,
  visualStyle,
  typographyMembers,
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
