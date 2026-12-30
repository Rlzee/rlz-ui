import type { RegistryPreset } from "@rlzee/registry";
import { cn } from "@rlzee/ui/lib/cn";
import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import {
  splitClasses,
  setAppearanceValue,
  appearanceFields,
  appearanceConflicts,
} from "@creator/core/lib/appearance";
import { isAnimationClass, setPartAnimation } from "@creator/features/animation/lib/animation-apply";
import {
  groupsForPart,
  type GroupMember,
  type StyleGroup,
} from "./style-groups";
import { splitClassVariants } from "@creator/features/class-editor/lib/class-editor-groups";

export type SharedStyleDifference = {
  key: string;
  kind: "changed" | "overlap";
  expected: string[];
  actual: string[];
};
export type PartGroupStatus = {
  group: StyleGroup;
  sharedClasses: string[];
  differences: SharedStyleDifference[];
};
export type SharedClassAnnotation = { groups: string[]; changed: boolean };

const sameTokens = (left: string[], right: string[]) => {
  const a = new Set(left);
  const b = new Set(right);
  return a.size === b.size && [...a].every((token) => b.has(token));
};

/** Class-level review, not a claim about computed CSS precedence. Never writes edits. */
export function partGroupStatuses(
  groups: StyleGroup[],
  member: GroupMember,
  classes: string,
  preset?: RegistryPreset
): PartGroupStatus[] {
  const effective = splitClasses(cn(classes));
  const current = new Set(effective);
  const fields = appearanceFields(classes);
  return groupsForPart(groups, member.component, member.part).map((group) => {
    let shared = group.classes ?? "";
    for (const [prefix, value] of Object.entries(group.values))
      shared = setAppearanceValue(shared, prefix, value);
    const sharedClasses = splitClasses(cn(shared)).filter(
      (token) =>
        !(["enter", "exit"] as const).some(
          (phase) => group.animations?.[phase] && isAnimationClass(token, phase)
        )
    );
    const differences: SharedStyleDifference[] = [];
    for (const token of sharedClasses) {
      const requiredField = appearanceFields(token)[0];
      const present =
        current.has(token) ||
        !!(
          requiredField &&
          fields.some(
            ({ prefix, value }) =>
              prefix === requiredField.prefix && value === requiredField.value
          )
        );
      const reapplied = new Set(splitClasses(cn(classes, token)));
      const actual = effective.filter((item) => {
        if (reapplied.has(item)) return false;
        // Font-size utilities also carry a default line-height in Tailwind's
        // merger. An explicitly independent leading value is not a size edit.
        if (appearanceFields(token).length && appearanceFields(item).length)
          return appearanceConflicts(`${token} ${item}`).length > 0;
        return true;
      });
      const base = splitClassVariants(token).at(-1)!;
      if (!base.startsWith("!") && !base.endsWith("!")) {
        for (const item of effective) {
          const parts = splitClassVariants(item);
          const utility = parts.at(-1)!;
          if (!utility.startsWith("!") && !utility.endsWith("!")) continue;
          parts[parts.length - 1] = utility.replace(/^!|!$/g, "");
          const ordinary = parts.join(":");
          if (
            requiredField &&
            appearanceFields(ordinary).length &&
            !appearanceConflicts(`${token} ${ordinary}`).length
          )
            continue;
          if (
            (ordinary === token ||
              !splitClasses(cn(ordinary, token)).includes(ordinary)) &&
            !actual.includes(item)
          )
            actual.push(item);
        }
      }
      if (!present || actual.length) {
        differences.push({
          key: token,
          kind: present ? "overlap" : "changed",
          expected: [token],
          actual,
        });
      }
    }
    if (preset) {
      for (const phase of ["enter", "exit"] as const) {
        const saved = group.animations?.[phase];
        if (!saved) continue;
        const restored = setPartAnimation(
          preset,
          { partClasses: { [member.part]: classes } },
          member.component,
          member.part,
          phase,
          saved.mode,
          saved.animation
        );
        const actual = splitClasses(classes).filter((token) =>
          isAnimationClass(token, phase)
        );
        const wanted = splitClasses(
          restored.partClasses ??
            partsOf(member.component).find(({ name }) => name === member.part)
              ?.classes ??
            ""
        ).filter((token) => isAnimationClass(token, phase));
        sharedClasses.push(...wanted);
        if (!sameTokens(actual, wanted))
          differences.push({
            key: `${phase} animation`,
            kind: "changed",
            expected: wanted,
            actual,
          });
      }
    }
    return { group, sharedClasses, differences };
  });
}

export function sharedClassAnnotations(statuses: PartGroupStatus[]) {
  const annotations: Record<string, SharedClassAnnotation> = {};
  const add = (token: string, name: string, changed: boolean) => {
    const previous = annotations[token];
    annotations[token] = {
      groups: [...new Set([...(previous?.groups ?? []), name])],
      changed: changed || !!previous?.changed,
    };
  };
  for (const { group, sharedClasses, differences } of statuses) {
    for (const token of sharedClasses) add(token, group.name, false);
    for (const difference of differences)
      for (const token of difference.actual) add(token, group.name, true);
  }
  return annotations;
}

export function sharedAppearanceAnnotations(statuses: PartGroupStatus[]) {
  const annotations: Record<string, SharedClassAnnotation> = {};
  const add = (classes: string[], name: string, changed: boolean) => {
    for (const { prefix } of appearanceFields(classes.join(" "))) {
      const previous = annotations[prefix];
      annotations[prefix] = {
        groups: [...new Set([...(previous?.groups ?? []), name])],
        changed: changed || !!previous?.changed,
      };
    }
  };
  for (const { group, sharedClasses, differences } of statuses) {
    add(sharedClasses, group.name, false);
    for (const { expected, actual } of differences) {
      add(expected, group.name, true);
      add(actual, group.name, true);
    }
  }
  return annotations;
}
