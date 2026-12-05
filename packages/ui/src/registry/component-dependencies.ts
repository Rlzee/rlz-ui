import { detectedDependencies } from "./capabilities.detected";

export type ComponentDependencyUse = {
  kind: "render" | "variants" | "classes" | "types";
  symbol: string;
  part?: string;
  slot?: string;
  props?: string[];
};
export type ComponentDependency = {
  component: string;
  uses: ComponentDependencyUse[];
};

/** Source-derived references, not installation dependencies or style groups. */
export function dependenciesOf(component: string): ComponentDependency[] {
  return Object.hasOwn(detectedDependencies, component)
    ? detectedDependencies[component]!
    : [];
}

/** Shortest runtime dependency paths; type-only references never imply styling impact. */
export function dependentsOf(
  component: string,
  graph: Record<string, ComponentDependency[]> = detectedDependencies
) {
  const found = new Map<string, { component: string; via: string[] }>();
  const queue = [{ component, via: [] as string[] }];
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i]!;
    for (const [consumer, dependencies] of Object.entries(graph)) {
      if (consumer === component || found.has(consumer)) continue;
      if (
        !dependencies.some(
          (entry) =>
            entry.component === current.component &&
            entry.uses.some(({ kind }) => kind !== "types")
        )
      )
        continue;
      const entry = {
        component: consumer,
        via:
          current.component === component
            ? []
            : [current.component, ...current.via],
      };
      found.set(consumer, entry);
      queue.push(entry);
    }
  }
  return [...found.values()].sort(
    (a, b) =>
      a.via.length - b.via.length || a.component.localeCompare(b.component)
  );
}
