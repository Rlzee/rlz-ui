"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Checkbox } from "@rlz/ui/components/ui/checkbox";
import { Input } from "@rlz/ui/components/ui/input";
import { InputGroup } from "@rlz/ui/components/ui/input-group";
import { ScrollArea } from "@rlz/ui/components/ui/scroll-area";
import { ChevronDown, Layers2, Search } from "lucide-react";
import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import {
  COMPONENT_CHOICES,
  type ComponentChoice,
} from "../lib/component-families";

export function ComponentCatalogue({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (selected: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const search = query.trim().toLowerCase();
  const matches = COMPONENT_CHOICES.filter((target) =>
    `${target.label} ${target.id} ${target.family} ${target.keywords}`
      .toLowerCase()
      .includes(search)
  );
  const families = [...new Set(matches.map((target) => target.family))];
  const renderTarget = (target: ComponentChoice) => {
    const detail = target.description;
    return (
      <label
        key={target.id}
        title={detail}
        className="grid min-w-0 cursor-pointer grid-cols-[auto_1fr] items-center gap-x-2 gap-y-0.5 rounded-md border p-2 text-xs has-data-checked:border-primary/50 has-data-checked:bg-primary/5"
      >
        <Checkbox
          className="shrink-0"
          aria-label={target.label}
          aria-describedby={
            detail ? `simple-component-${target.id}-description` : undefined
          }
          checked={selected.includes(target.id)}
          onCheckedChange={(checked) =>
            onChange(
              checked
                ? [...selected, target.id]
                : selected.filter((item) => item !== target.id)
            )
          }
        />
        <span className="min-w-0">{target.label}</span>
        {detail && (
          <span
            id={`simple-component-${target.id}-description`}
            className="col-start-2 min-w-0 text-[11px] leading-4 text-muted-foreground"
          >
            {detail}
          </span>
        )}
      </label>
    );
  };
  const updateOverflow = useCallback(() => {
    const element = viewport.current;
    if (element)
      setHasMore(
        element.scrollHeight - element.clientHeight - element.scrollTop > 2
      );
  }, []);
  useEffect(() => {
    const observer = new ResizeObserver(updateOverflow);
    if (viewport.current) observer.observe(viewport.current);
    if (content.current) observer.observe(content.current);
    updateOverflow();
    return () => observer.disconnect();
  }, [updateOverflow]);

  return (
    <section
      aria-label="Component catalogue"
      className="overflow-hidden rounded-lg border"
    >
      <div className="space-y-2 border-b p-3">
        <InputGroup>
          <InputGroup.Addon align="inline-start">
            <Search />
          </InputGroup.Addon>
          <Input
            aria-label="Search components"
            placeholder="Find a component or family…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (viewport.current) viewport.current.scrollTop = 0;
            }}
          />
        </InputGroup>
        <p role="status" className="text-[11px] text-muted-foreground">
          {matches.length} choices · {families.length} families
        </p>
      </div>
      <ScrollArea
        orientation="vertical"
        scrollFade
        scrollbarGutter
        className="h-[clamp(18rem,38vh,24rem)]"
        viewportProps={{
          ref: viewport,
          onScroll: updateOverflow,
          "aria-label": "Browse component families",
        }}
        scrollbarProps={{
          className: "opacity-100",
          "aria-label": "Component catalogue scrollbar",
        }}
      >
        <div ref={content} className="space-y-1 p-2">
          {!matches.length && (
            <p className="p-3 text-xs text-muted-foreground">
              No matching components.
            </p>
          )}
          {families.map((family) => (
            <CollapsibleProperties
              key={search ? `${family}:${search}` : family}
              name={family}
              defaultOpen={
                !!search || family === "Controls" || family === "Surfaces"
              }
            >
              <div
                className={`grid ${
                  family === "Controls" ? "grid-cols-1" : "grid-cols-2"
                } gap-1.5 py-2`}
              >
                {matches
                  .filter((target) => target.family === family)
                  .map(renderTarget)}
              </div>
            </CollapsibleProperties>
          ))}
        </div>
      </ScrollArea>
      <div className="flex items-center justify-center gap-1.5 border-t bg-muted/20 px-3 py-2 text-[11px] text-muted-foreground">
        {hasMore ? (
          <ChevronDown className="size-3.5" aria-hidden="true" />
        ) : (
          <Layers2 className="size-3.5" aria-hidden="true" />
        )}
        <span>
          {!matches.length
            ? "Try another component or family"
            : hasMore
            ? "Scroll for more components"
            : search
            ? "Matching components shown above"
            : "Expand a family to see its components"}
        </span>
      </div>
    </section>
  );
}
