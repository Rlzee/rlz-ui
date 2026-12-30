"use client";

import { createContext, useContext } from "react";
import { useSetAtom } from "jotai";
import { ArrowUpRight, GitBranch, Link2 } from "lucide-react";
import {
  dependenciesOf,
  dependentsOf,
  type ComponentDependencyUse,
} from "@rlzee/ui/registry/component-dependencies";
import type { DocsNavItem } from "@/lib/docs";
import { selectedComponentAtom } from "@/hooks/use-selected-component";
import { classEditorRequestAtom } from "@creator/features/class-editor/state/class-editor-state";
import { slugFromId } from "@creator/shared/lib/slug";
import { titleCase } from "@creator/core/lib/component-edits";
import type { GroupMember } from "@creator/features/style-groups/lib/style-groups";

export const DependencyNavigationContext = createContext<DocsNavItem[]>([]);
const label = (id: string) => titleCase(id.replaceAll("-", " "));
const describeUse = (use: ComponentDependencyUse) => {
  const kind = {
    render: "component",
    variants: "variant styles",
    classes: "shared classes",
    types: "prop types",
  }[use.kind];
  return `${use.part ? `${use.part}: ` : ""}${kind} · ${use.symbol}${
    use.props?.length ? ` (${use.props.join(", ")})` : ""
  }`;
};

function ComponentLink({ component }: { component: string }) {
  const items = useContext(DependencyNavigationContext);
  const select = useSetAtom(selectedComponentAtom);
  const closeEditor = useSetAtom(classEditorRequestAtom);
  const item = items.find((item) => slugFromId(item.id) === component);
  if (!item) return <span className="font-medium">{label(component)}</span>;
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 text-left font-medium hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      aria-label={`Open ${item.name} dependencies`}
      onClick={() => {
        closeEditor(null);
        select(item);
      }}
    >
      {item.name}
      <ArrowUpRight aria-hidden="true" className="size-3" />
    </button>
  );
}

export function ComponentDependencies({ component }: { component: string }) {
  const dependencies = dependenciesOf(component);
  const runtime = dependencies.filter(({ uses }) =>
    uses.some(({ kind }) => kind !== "types")
  );
  const types = dependencies.filter(({ uses }) =>
    uses.every(({ kind }) => kind === "types")
  );
  const dependents = dependentsOf(component);
  return (
    <section
      aria-label="Component dependencies"
      className="flex flex-col gap-3 px-2 py-2 text-xs"
    >
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Detected from source code. Unlike style groups, these are component
        dependencies: changes may carry through to their consumers.
      </p>
      <div>
        <h4 className="mb-1.5 font-medium">Uses ({runtime.length})</h4>
        {!runtime.length && (
          <p className="text-[11px] text-muted-foreground">
            No rendered components or shared style helpers detected.
          </p>
        )}
        <ul className="space-y-2">
          {runtime.map(({ component, uses }) => (
            <li key={component}>
              <ComponentLink component={component} />
              <ul className="mt-0.5 space-y-0.5 text-[11px] text-muted-foreground">
                {uses
                  .filter(({ kind }) => kind !== "types")
                  .map((use, index) => (
                    <li key={index} className="break-words">
                      {describeUse(use)}
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="mb-1.5 font-medium">Used by ({dependents.length})</h4>
        {!dependents.length && (
          <p className="text-[11px] text-muted-foreground">
            No runtime consumers detected.
          </p>
        )}
        <ul className="space-y-1.5">
          {dependents.map(({ component, via }) => (
            <li key={component}>
              <ComponentLink component={component} />
              <span className="ml-1 text-[11px] text-muted-foreground">
                {via.length ? `via ${via.map(label).join(" → ")}` : "directly"}
              </span>
            </li>
          ))}
        </ul>
        {!!dependents.length && (
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            The impact depends on the parts, props and helpers reused. Not every
            edit affects every consumer.
          </p>
        )}
      </div>
      {!!types.length && (
        <details className="text-[11px] text-muted-foreground">
          <summary className="cursor-pointer">
            Type-only references ({types.length})
          </summary>
          <p className="mt-1">Prop types alone do not share runtime styles.</p>
          <ul className="mt-1 space-y-1">
            {types.map(({ component, uses }) => (
              <li key={component}>
                <ComponentLink component={component} /> ·{" "}
                {uses.map(describeUse).join("; ")}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

export function PartDependencyBadge({ member }: { member?: GroupMember }) {
  const dependencies = member
    ? dependenciesOf(member.component).filter(({ uses }) =>
        uses.some((use) => use.part === member.part && use.kind !== "types")
      )
    : [];
  if (!dependencies.length) return null;
  return (
    <span
      aria-label="Uses shared component styles"
      title={dependencies
        .map(
          ({ component, uses }) =>
            `${label(component)}: ${uses
              .filter(
                (use) => use.part === member!.part && use.kind !== "types"
              )
              .map(describeUse)
              .join("; ")}`
        )
        .join("\n")}
      className="inline-flex shrink-0 items-center gap-1 rounded border border-border/60 px-1 py-0.5 text-[10px] text-muted-foreground"
    >
      <Link2 aria-hidden="true" className="size-3" />
      Uses{" "}
      {dependencies.length === 1
        ? label(dependencies[0]!.component)
        : `${dependencies.length} components`}
    </span>
  );
}

export function DependencyImpactNotice({ component }: { component?: string }) {
  const dependents = component ? dependentsOf(component) : [];
  if (!dependents.length) return null;
  return (
    <section
      aria-label="Component dependency impact"
      className="rounded-lg border border-border/60 bg-accent/20 p-2.5 text-xs"
    >
      <p className="flex items-center gap-1.5 font-medium">
        <GitBranch aria-hidden="true" className="size-3.5" />
        Changes to {label(component!)} may affect {dependents.length} other
        components
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        {dependents.map(({ component }) => label(component)).join(", ")}. These
        are source dependencies, not style groups; the effect depends on what
        each component reuses.
      </p>
    </section>
  );
}

export function PartDependencyNotice({ member }: { member?: GroupMember }) {
  const dependencies = member
    ? dependenciesOf(member.component).flatMap(({ component, uses }) => {
        const shared = uses.filter(
          (use) => use.part === member.part && use.kind !== "types"
        );
        return shared.length ? [{ component, uses: shared }] : [];
      })
    : [];
  if (!dependencies.length) return null;
  return (
    <section
      aria-label="Reused component styles"
      className="rounded-lg border border-border/60 bg-accent/20 p-2.5 text-xs"
    >
      <p className="flex items-center gap-1.5 font-medium">
        <Link2 aria-hidden="true" className="size-3.5" />
        This part reuses other components
      </p>
      <ul className="mt-1 space-y-1 text-[11px] text-muted-foreground">
        {dependencies.map(({ component, uses }) => (
          <li key={component}>
            <ComponentLink component={component} /> ·{" "}
            {uses.map(describeUse).join("; ")}
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        Editing this part's own classes does not edit those shared components.
      </p>
    </section>
  );
}
