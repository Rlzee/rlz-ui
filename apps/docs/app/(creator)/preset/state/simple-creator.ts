import { atom } from "jotai";
import { componentEditsAtom } from "./preset-builder";
import { creatorHistoryActionAtom } from "./creator-history-action";
import {
  applySimpleProperty,
  resetSimpleProperty,
  SIMPLE_PROPERTIES,
} from "../lib/simple-creator";
import type { GroupMember } from "../lib/style-groups";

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
