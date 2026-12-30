"use client";

import * as React from "react";
import { Link2, Search, TriangleAlert, X } from "lucide-react";
import { Input } from "@rlzee/ui/components/ui/input";
import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { CollapsibleSection } from "@creator/shared/components/collapsible-section";
import { groupedClasses, replaceClass } from "@creator/features/class-editor/lib/class-editor-groups";
import { cn } from "@rlzee/ui/lib/cn";
import type { SharedClassAnnotation } from "@creator/features/style-groups/lib/style-group-status";

export function GroupedClassEditor({
  value,
  onChange,
  annotations = {},
}: {
  value: string;
  onChange: (value: string) => void;
  annotations?: Record<string, SharedClassAnnotation>;
}) {
  const [search, setSearch] = React.useState("");
  const [editing, setEditing] = React.useState<{
    index: number;
    text: string;
  } | null>(null);
  const groups = React.useMemo(() => groupedClasses(value), [value]);
  const query = search.trim().toLowerCase();
  const filtered = groups
    .map((group) => ({
      ...group,
      entries: group.entries.filter(
        ({ token }) =>
          group.name.toLowerCase().includes(query) ||
          token.toLowerCase().includes(query)
      ),
    }))
    .filter((group) => group.entries.length > 0);
  const count = groups.reduce((sum, group) => sum + group.entries.length, 0);

  function commit() {
    if (!editing) return;
    onChange(replaceClass(value, editing.index, editing.text));
    setEditing(null);
  }

  return (
    <section
      aria-label="Grouped Tailwind classes"
      className="flex min-w-0 flex-col gap-3"
    >
      <InputGroup>
        <InputGroup.Addon align="inline-start">
          <Search />
        </InputGroup.Addon>
        <Input
          aria-label="Filter applied classes"
          placeholder="Filter applied classes…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </InputGroup>
      <p className="text-xs text-muted-foreground">
        {count} {count === 1 ? "class" : "classes"} · {groups.length}{" "}
        {groups.length === 1 ? "group" : "groups"} · Click a class to edit
      </p>
      {filtered.length === 0 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {count
            ? "No matching classes."
            : "No classes yet. Add a utility from the explorer or switch to Raw."}
        </p>
      )}
      {filtered.map((group) => (
        <CollapsibleSection
          key={group.name}
          className="border-border/50 bg-transparent shadow-none [&>button]:py-2 [&>button]:text-xs [&>button]:font-medium [&>button]:hover:bg-accent/40"
          header={
            <>
              {group.name === "Other" ? "Custom & other" : group.name}
              <span className="ml-auto rounded bg-accent/50 px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                {group.entries.length}
              </span>
            </>
          }
        >
          <div className="flex min-w-0 flex-wrap gap-1.5 px-3 pt-1 pb-3">
            {group.entries.map(({ token, index }) =>
              editing?.index === index ? (
                <input
                  key={index}
                  autoFocus
                  aria-label={`Edit ${token}`}
                  value={editing.text}
                  onChange={(event) =>
                    setEditing({ index, text: event.target.value })
                  }
                  onBlur={commit}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.stopPropagation();
                      commit();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      setEditing(null);
                    }
                  }}
                  style={{
                    width: `${Math.max(14, editing.text.length + 2)}ch`,
                  }}
                  className="max-w-full rounded-md border border-ring bg-background px-2 py-1 font-mono text-xs outline-none ring-1 ring-ring"
                />
              ) : (
                <span
                  key={index}
                  className={cn(
                    "inline-flex max-w-full items-start rounded-md border border-border/60 bg-accent/40 text-xs",
                    annotations[token]?.changed &&
                      "border-warning/40 bg-warning/5"
                  )}
                >
                  <button
                    type="button"
                    title={`Click to edit ${token}${
                      annotations[token]
                        ? ` · ${
                            annotations[token].changed
                              ? "Differs from"
                              : "Shared with"
                          } ${annotations[token].groups.join(", ")}`
                        : ""
                    }`}
                    aria-label={`Edit ${token}`}
                    onClick={() => setEditing({ index, text: token })}
                    className="min-w-0 cursor-text rounded-l-md px-2 py-1 text-left font-mono break-all transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {token}
                    {annotations[token] &&
                      (annotations[token].changed ? (
                        <TriangleAlert
                          aria-hidden="true"
                          className="ml-1 inline size-3 text-warning"
                        />
                      ) : (
                        <Link2
                          aria-hidden="true"
                          className="ml-1 inline size-3 text-muted-foreground"
                        />
                      ))}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${token}`}
                    onClick={() => onChange(replaceClass(value, index, ""))}
                    className="shrink-0 rounded-r-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              )
            )}
          </div>
        </CollapsibleSection>
      ))}
    </section>
  );
}
