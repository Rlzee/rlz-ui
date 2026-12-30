import { atom } from "jotai";
import { cn } from "@rlzee/ui/lib/cn";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import {
  editGroupParts,
  type GroupMember,
} from "@creator/features/style-groups/lib/style-groups";
import {
  applySimpleProperty,
  resetSimpleProperty,
  SIMPLE_PROPERTIES,
} from "../lib/simple-properties";

export const COMPONENT_COLOR_CHOICES = {
  bg: [
    ["transparent", "Transparent"],
    ["background", "Page"],
    ["card", "Surface"],
    ["accent", "Soft accent"],
    ["primary", "Primary"],
  ],
  text: [
    ["foreground", "Default"],
    ["card-foreground", "Surface text"],
    ["muted-foreground", "Secondary"],
    ["primary", "Primary"],
    ["primary-foreground", "On primary"],
  ],
  border: [
    ["border", "Subtle"],
    ["foreground", "Text"],
    ["primary", "Primary"],
  ],
} as const;

export const applyComponentColorAtom = atom(
  null,
  (
    get,
    set,
    members: GroupMember[],
    channel: keyof typeof COMPONENT_COLOR_CHOICES,
    value: string
  ) => {
    if (
      !members.length ||
      !COMPONENT_COLOR_CHOICES[channel]?.some(([key]) => key === value)
    )
      return;
    const current = get(componentEditsAtom);
    const next = editGroupParts(current, members, (classes) =>
      cn(classes, `${channel}-${value}`)
    );
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Component color updated",
      detail: channel,
    });
    set(componentEditsAtom, next);
  }
);

export const applySimplePropertyAtom = atom(
  null,
  (get, set, members: GroupMember[], prefix: string, value: string) => {
    const current = get(componentEditsAtom);
    const next = applySimpleProperty(current, members, prefix, value);
    if (next === current) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: `${
        SIMPLE_PROPERTIES.find((item) => item.prefix === prefix)!.label
      } updated`,
      detail: "Simple mode · Multiple components",
    });
    set(componentEditsAtom, next);
  }
);

export const resetSimplePropertyAtom = atom(
  null,
  (get, set, members: GroupMember[], prefix: string) => {
    const current = get(componentEditsAtom);
    const next = resetSimpleProperty(current, members, prefix);
    if (next === current) return;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: `${
        SIMPLE_PROPERTIES.find((item) => item.prefix === prefix)!.label
      } restored`,
      detail: "Simple mode · Selected components",
    });
    set(componentEditsAtom, next);
  }
);
