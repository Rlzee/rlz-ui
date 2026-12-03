"use client";

import * as React from "react";
import { ChevronRight, Search, X } from "lucide-react";
import { Input } from "@rlz/ui/components/ui/input";
import { InputGroup } from "@rlz/ui/components/ui/input-group";
import { Collapsible } from "@rlz/ui/components/ui/collapsible";
import { groupedClasses, replaceClass } from "../../../lib/class-editor-groups";

export function GroupedClassEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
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
          placeholder={`Find among ${count} classes…`}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </InputGroup>
      <p className="text-xs text-muted-foreground">
        {count} classes · {groups.length} groups. Click a class to edit it.
        Original order is preserved.
      </p>
      {filtered.length === 0 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {count
            ? "No matching classes."
            : "No classes yet. Add a utility from the explorer or switch to Raw."}
        </p>
      )}
      {filtered.map((group) => (
        <Collapsible
          key={group.name}
          defaultOpen
          className="group/collapsible min-w-0 rounded-lg border bg-background"
        >
          <Collapsible.Trigger className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium hover:bg-accent/70 group-data-open/collapsible:rounded-b-none">
            <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-data-open/collapsible:rotate-90" />
            {group.name}
            <span className="ml-auto rounded bg-accent px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
              {group.entries.length}
            </span>
          </Collapsible.Trigger>
          <Collapsible.Panel>
            <div className="flex min-w-0 flex-wrap gap-1.5 border-t border-border/50 p-3">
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
                    className="inline-flex max-w-full items-start rounded-lg border bg-accent text-xs"
                  >
                    <button
                      type="button"
                      title={token}
                      aria-label={`Edit ${token}`}
                      onClick={() => setEditing({ index, text: token })}
                      className="min-w-0 rounded-l-md px-2 py-1 text-left font-mono break-all hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {token}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${token}`}
                      onClick={() => onChange(replaceClass(value, index, ""))}
                      className="shrink-0 rounded-r-md p-1.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                )
              )}
            </div>
          </Collapsible.Panel>
        </Collapsible>
      ))}
    </section>
  );
}
