import type { GroupMember } from "@creator/features/style-groups/lib/style-groups";
import { SIMPLE_TARGETS } from "./simple-properties";

type SimpleTarget = (typeof SIMPLE_TARGETS)[number];
export type ComponentChoice = {
  id: string;
  label: string;
  family: SimpleTarget["family"];
  kind: SimpleTarget["kind"];
  members: GroupMember[];
  description?: string;
  keywords: string;
};

const composed = new Set(["select", "textarea", "combobox", "autocomplete"]);
const familyMembers = (components: string[]) =>
  SIMPLE_TARGETS.filter((target) => components.includes(target.component)).map(
    ({ component, part }) => ({ component, part })
  );

/** Simple edits complete control families; individual exceptions belong in Advanced. */
export const COMPONENT_CHOICES: ComponentChoice[] = SIMPLE_TARGETS.filter(
  (target) => !composed.has(target.component)
).map((target) => {
  const members =
    target.component === "button"
      ? familyMembers(["button", "select"])
      : target.component === "input"
      ? familyMembers(["input", "textarea", "combobox", "autocomplete"])
      : [{ component: target.component, part: target.part }];
  return {
    id: target.component,
    label: target.component === "input" ? "Fields" : target.label,
    family: target.family,
    kind: target.kind,
    members,
    description:
      target.component === "button"
        ? "Buttons and Selects"
        : target.component === "input"
        ? "Inputs, text areas, comboboxes and autocomplete"
        : undefined,
    keywords: members
      .map(({ component }) => {
        const member = SIMPLE_TARGETS.find(
          (item) => item.component === component
        )!;
        return `${member.label} ${member.component}`;
      })
      .join(" "),
  };
});

export function selectedComponentMembers(
  ids: readonly string[]
): GroupMember[] {
  const found = new Map<string, GroupMember>();
  for (const choice of COMPONENT_CHOICES.filter(({ id }) => ids.includes(id))) {
    for (const member of choice.members)
      found.set(`${member.component}:${member.part}`, member);
  }
  return [...found.values()];
}
