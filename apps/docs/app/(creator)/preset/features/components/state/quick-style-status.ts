import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import type { ComponentEdits } from "@creator/features/style-groups/lib/style-groups";

export type QuickStyleStatus = "none" | "mixed" | "all";
export function styleStatus(values: boolean[]): QuickStyleStatus {
  return values.length && values.every(Boolean)
    ? "all"
    : values.some(Boolean)
    ? "mixed"
    : "none";
}
export function partStyleClasses(
  edits: ComponentEdits,
  component: string,
  part: string
) {
  return (
    edits[component]?.partClasses?.[part] ??
    edits[component]?.baseClasses?.[part] ??
    partsOf(component).find(({ name }) => name === part)?.classes ??
    ""
  );
}
export function hasStyleClass(classes: string, token: string) {
  return classes.split(/\s+/).includes(token);
}
export function removeStyleClasses(classes: string, tokens: string[]) {
  const removed = new Set(tokens);
  return classes
    .split(/\s+/)
    .filter((token) => !removed.has(token))
    .join(" ");
}
