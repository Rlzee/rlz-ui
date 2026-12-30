"use client";

import * as React from "react";
import { Check, Plus, Search } from "lucide-react";
import { Input } from "@rlzee/ui/components/ui/input";
import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { tailwindCompletions } from "@creator/features/class-editor/lib/tailwind-completions";

const CATEGORIES = [
  "All",
  "Preset utility",
  "Preset color",
  "Spacing",
  "Radius",
  "Typography",
  "Layout",
  "Flexbox",
  "Effects",
  "Variant",
] as const;

export function TailwindClassExplorer({
  value,
  colorTokens,
  utilities,
  onInsert,
  insertionMode = "cursor",
}: {
  value: string;
  colorTokens: string[];
  utilities?: Record<string, string>;
  onInsert: (value: string) => void;
  insertionMode?: "cursor" | "append";
}) {
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string>("All");
  const applied = React.useMemo(
    () => new Set(value.match(/\S+/g) ?? []),
    [value]
  );
  const items = React.useMemo(
    () => tailwindCompletions(colorTokens, utilities),
    [colorTokens, utilities]
  );
  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return items
      .filter(
        (item) =>
          (category === "All" || item.category === category) &&
          (!query ||
            item.label.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query))
      )
      .slice(0, 100);
  }, [items, category, search]);

  return (
    <section
      aria-label="Tailwind class explorer"
      className="flex min-h-0 min-w-0 flex-col gap-3 rounded-xl border border-border/60 bg-accent/20 p-4"
    >
      <div>
        <h3 className="text-sm font-semibold">Add a class</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {insertionMode === "append"
            ? "Choose a utility to add it to the matching group."
            : "Choose a utility to insert it at the editor cursor."}
        </p>
      </div>
      <InputGroup>
        <InputGroup.Addon align="inline-start">
          <Search />
        </InputGroup.Addon>
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Find a class to add…"
          aria-label="Search Tailwind classes"
        />
      </InputGroup>

      <div
        role="group"
        aria-label="Filter by utility category"
        className="flex flex-wrap items-center gap-1.5"
      >
        {CATEGORIES.map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
            className="min-h-7 shrink-0 rounded-lg border border-border/50 px-2.5 py-1 text-xs whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-border aria-pressed:bg-accent aria-pressed:text-foreground"
          >
            {name}
          </button>
        ))}
      </div>

      <ScrollArea
        orientation="vertical"
        className="h-72 min-h-0 overflow-hidden rounded-lg border border-border/50 bg-background"
      >
        {filtered.length === 0 ? (
          <p className="p-3 text-xs text-muted-foreground">
            No matching classes.
          </p>
        ) : (
          <div>
            {filtered.map((item) => (
              <button
                type="button"
                key={item.label}
                disabled={applied.has(item.label)}
                onClick={() => onInsert(item.label)}
                aria-label={
                  applied.has(item.label)
                    ? `${item.label} already added`
                    : `Add ${item.label}`
                }
                title={item.description}
                className="group flex w-full items-center justify-between gap-3 border-b border-border/40 px-3 py-2.5 text-left transition-colors last:border-b-0 enabled:hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:bg-accent"
              >
                <span className="min-w-0">
                  <span className="block truncate font-mono text-xs">
                    {item.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {item.description}
                  </span>
                </span>
                {applied.has(item.label) ? (
                  <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                    <Check className="size-3.5" />
                    Added
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-2">
                    {item.token && (
                      <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        token
                      </span>
                    )}
                    <Plus className="size-4 text-muted-foreground group-hover:text-foreground" />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </ScrollArea>

      <p className="text-[11px] text-muted-foreground">
        {filtered.length === 100
          ? "Showing the first 100 matches. Refine your search to see more."
          : `${filtered.length} ${
              filtered.length === 1 ? "utility" : "utilities"
            } found.`}
      </p>
    </section>
  );
}
