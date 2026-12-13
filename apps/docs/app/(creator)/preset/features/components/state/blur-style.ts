import { atom } from "jotai";
import { cn } from "@rlz/ui/lib/cn";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import {
  editGroupParts,
  type GroupMember,
  type ComponentEdits,
} from "@creator/features/style-groups/lib/style-groups";
import {
  hasStyleClass,
  partStyleClasses,
  removeStyleClasses,
  styleStatus,
} from "./quick-style-status";

const POPUP_COMPONENTS = new Set([
  "popover",
  "menu",
  "tooltip",
  "select",
  "combobox",
  "autocomplete",
]);
const COMPOSED_POPUPS = new Set(["select", "combobox", "autocomplete"]);
export const BLUR_CLASSES = "bg-popover/70 backdrop-blur-md";

export function blurTargets(members: GroupMember[]) {
  const targets = new Map<string, GroupMember>();
  for (const { component, part } of members) {
    if (
      POPUP_COMPONENTS.has(component) &&
      (part === "Popup" || COMPOSED_POPUPS.has(component))
    ) {
      targets.set(component, { component, part: "Popup" });
    }
  }
  return [...targets.values()];
}

export function blurStyleStatus(edits: ComponentEdits, members: GroupMember[]) {
  return styleStatus(
    blurTargets(members).flatMap(({ component, part }) => {
      const classes = partStyleClasses(edits, component, part);
      return BLUR_CLASSES.split(" ").map((token) =>
        hasStyleClass(classes, token)
      );
    })
  );
}

export const removeBlurStyleAtom = atom(
  null,
  (get, set, members: GroupMember[]) => {
    const current = get(componentEditsAtom);
    const tokens = BLUR_CLASSES.split(" ");
    const targets = blurTargets(members).filter(({ component, part }) =>
      tokens.some((token) =>
        hasStyleClass(partStyleClasses(current, component, part), token)
      )
    );
    const next = editGroupParts(current, targets, (classes, original) => {
      const restoreBackground = hasStyleClass(classes, "bg-popover/70");
      const remaining = removeStyleClasses(classes, tokens);
      return restoreBackground
        ? cn(
            remaining,
            original
              .split(/\s+/)
              .filter((token) =>
                /^bg-(popover|background)(\/\S+)?$/.test(token)
              )
              .join(" ")
          )
        : remaining;
    });
    if (JSON.stringify(next) === JSON.stringify(current)) return false;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Blur style removed",
      detail: "Selected popups",
    });
    set(componentEditsAtom, next);
    return true;
  }
);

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
