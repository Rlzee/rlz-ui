import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { cn } from "@rlzee/ui/lib/cn";
import { simplePropertyValue } from "@creator/features/components/lib/simple-properties";
import type {
  ComponentEdits,
  GroupMember,
} from "@creator/features/style-groups/lib/style-groups";

/** Read semantic utilities such as ui-title without writing expanded classes to the preset. */
export function typographyPropertyValue(
  edits: ComponentEdits,
  members: GroupMember[],
  prefix: string,
  utilities: Record<string, string> = {}
) {
  const definitions = { ...defaultPreset.base.utilities, ...utilities };
  const expand = (classes: string, seen = new Set<string>()): string =>
    classes
      .split(/\s+/)
      .flatMap((token) => {
        const definition = definitions[token];
        return definition && !seen.has(token)
          ? [expand(definition, new Set([...seen, token])), token]
          : [token];
      })
      .join(" ");
  const values = members.map(({ component, part }) => {
    const classes =
      edits[component]?.partClasses?.[part] ??
      edits[component]?.baseClasses?.[part] ??
      partsOf(component).find((item) => item.name === part)!.classes;
    const expanded = cn(expand(classes), classes);
    const value = simplePropertyValue(
      {
        [component]: { partClasses: { [part]: expanded } },
      },
      [{ component, part }],
      prefix
    );
    // These are inherited CSS defaults, not guesses about sizes or line heights.
    return (
      value ??
      (prefix === "font"
        ? "normal"
        : prefix === "case"
        ? "normal-case"
        : undefined)
    );
  });
  return values.length && values.every((value) => value === values[0])
    ? values[0]
    : undefined;
}
