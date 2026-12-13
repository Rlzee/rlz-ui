import { atom } from "jotai";
import { cn } from "@rlz/ui/lib/cn";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import {
  editGroupParts,
  type GroupMember,
} from "@creator/features/style-groups/lib/style-groups";

const POPUP_COMPONENTS = new Set(["popover", "menu", "tooltip", "select", "combobox", "autocomplete"]);
const COMPOSED_POPUPS = new Set(["select", "combobox", "autocomplete"]);
export const BLUR_CLASSES = "bg-popover/70 backdrop-blur-md";

export function blurTargets(members: GroupMember[]) {
  const targets = new Map<string, GroupMember>();
  for (const { component, part } of members) {
    if (POPUP_COMPONENTS.has(component) && (part === "Popup" || COMPOSED_POPUPS.has(component))) {
      targets.set(component, { component, part: "Popup" });
    }
  }
  return [...targets.values()];
}

export const applyBlurStyleAtom = atom(
  null,
  (get, set, members: GroupMember[]) => {
    const targets = blurTargets(members);
    if (!targets.length) return false;
    const current = get(componentEditsAtom);
    const next = editGroupParts(current, targets, (classes) =>
      cn(classes, BLUR_CLASSES)
    );
    if (JSON.stringify(next) === JSON.stringify(current)) return false;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Blur style applied",
      detail: targets.map(({ component }) => component).join(", "),
    });
    set(componentEditsAtom, next);
    return true;
  }
);
