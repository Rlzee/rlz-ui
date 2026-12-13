import { atom } from "jotai";
import { cn } from "@rlz/ui/lib/cn";
import { variantClassesOf } from "@rlz/ui/registry/resolve-capabilities";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { creatorHistoryActionAtom } from "@creator/features/history/state/creator-history-action";
import {
  editGroupParts,
  type GroupMember,
} from "@creator/features/style-groups/lib/style-groups";

export const GRADIENT_CLASS =
  "bg-[linear-gradient(135deg,var(--primary),color-mix(in_srgb,var(--primary)_70%,var(--foreground)))]";

export function gradientTargets(members: GroupMember[]) {
  return [
    ...new Set(
      members
        .filter(
          ({ component, part }) =>
            part === "Root" &&
            ["button", "badge", "switch", "checkbox"].includes(component)
        )
        .map(({ component }) => component)
    ),
  ];
}

/** Primary-only for Button/Badge, checked-only for selection controls. */
export const applyGradientStyleAtom = atom(
  null,
  (get, set, members: GroupMember[]) => {
    const targets = gradientTargets(members);
    if (!targets.length) return false;
    const current = get(componentEditsAtom);
    let next = current;
    for (const component of ["button", "badge"]) {
      if (!targets.includes(component)) continue;
      const edit = current[component] ?? {};
      const options = edit.variants?.variant ?? [];
      const primary = options.find(({ value }) => value === "primary");
      const classes = cn(
        primary?.classes ??
          variantClassesOf(component)?.byValue?.variant?.primary,
        GRADIENT_CLASS
      );
      const variant = primary
        ? options.map((option) =>
            option.value === "primary" ? { ...option, classes } : option
          )
        : [...options, { value: "primary", classes }];
      next = {
        ...next,
        [component]: { ...edit, variants: { ...edit.variants, variant } },
      };
    }
    const checkedMembers = targets.flatMap((component): GroupMember[] =>
      component === "switch"
        ? [{ component, part: "Root" }]
        : component === "checkbox"
        ? [
            { component, part: "Root" },
            { component, part: "Indicator" },
          ]
        : []
    );
    next = editGroupParts(next, checkedMembers, (classes) =>
      cn(classes, `data-checked:${GRADIENT_CLASS}`)
    );
    if (JSON.stringify(next) === JSON.stringify(current)) return false;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Gradient style applied",
      detail: targets.join(", "),
    });
    set(componentEditsAtom, next);
    return true;
  }
);
