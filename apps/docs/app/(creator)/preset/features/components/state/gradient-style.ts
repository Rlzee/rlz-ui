import { atom } from "jotai";
import { cn } from "@rlz/ui/lib/cn";
import { capabilitiesOf, variantClassesOf } from "@rlz/ui/registry/resolve-capabilities";
import { currentVariantOptions } from "@creator/core/lib/component-edits";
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

function checkedParts(component: string): GroupMember[] {
  return component === "switch"
    ? [{ component, part: "Root" }]
    : component === "checkbox"
    ? [
        { component, part: "Root" },
        { component, part: "Indicator" },
      ]
    : [];
}

export function gradientStyleStatus(
  edits: ComponentEdits,
  members: GroupMember[]
) {
  return styleStatus(
    gradientTargets(members).flatMap((component) =>
      component === "button" || component === "badge"
        ? [
            hasStyleClass(
              edits[component]?.variants?.variant?.find(
                ({ value }) => value === "primary"
              )?.classes ?? "",
              GRADIENT_CLASS
            ),
          ]
        : checkedParts(component).map(({ part }) =>
            hasStyleClass(
              partStyleClasses(edits, component, part),
              `data-checked:${GRADIENT_CLASS}`
            )
          )
    )
  );
}

export const removeGradientStyleAtom = atom(
  null,
  (get, set, members: GroupMember[]) => {
    const current = get(componentEditsAtom);
    let next = current;
    for (const component of gradientTargets(members)) {
      if (component === "button" || component === "badge") {
        const edit = next[component];
        if (!edit?.variants?.variant) continue;
        const variant = edit.variants.variant.map((option) =>
          option.value === "primary" &&
          hasStyleClass(option.classes ?? "", GRADIENT_CLASS)
            ? {
                ...option,
                classes: removeStyleClasses(option.classes!, [GRADIENT_CLASS]),
              }
            : option
        );
        next = {
          ...next,
          [component]: { ...edit, variants: { ...edit.variants, variant } },
        };
      } else {
        const targets = checkedParts(component).filter(({ part }) =>
          hasStyleClass(
            partStyleClasses(next, component, part),
            `data-checked:${GRADIENT_CLASS}`
          )
        );
        next = editGroupParts(next, targets, (classes) =>
          removeStyleClasses(classes, [`data-checked:${GRADIENT_CLASS}`])
        );
      }
    }
    if (JSON.stringify(next) === JSON.stringify(current)) return false;
    set(creatorHistoryActionAtom, {
      kind: "component",
      title: "Gradient style removed",
      detail: "Selected compatible components",
    });
    set(componentEditsAtom, next);
    return true;
  }
);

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
      const axis = capabilitiesOf(component)?.variants?.find(({ name }) => name === "variant");
      if (!axis) continue;
      const options = currentVariantOptions(axis, edit);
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
