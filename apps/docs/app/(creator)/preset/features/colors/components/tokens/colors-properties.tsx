"use client";

import * as React from "react";
import { useAtomValue, useSetAtom } from "jotai";

import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { Input } from "@rlzee/ui/components/ui/input";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";

import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import {
  presetColorsAtom,
  updatePresetColorAtom,
} from "@creator/core/state/editor-selectors";

import { Search } from "lucide-react";

import { ColorRowItem } from "./color-row-item";

const DEFAULT_OPEN = new Set(["primary", "secondary-accent"]);

export function ColorProperties({
  onModeFocus,
}: { onModeFocus?: (mode: "light" | "dark") => void } = {}) {
  const colors = useAtomValue(presetColorsAtom);
  const updateColor = useSetAtom(updatePresetColorAtom);

  const [search, setSearch] = React.useState("");

  const filtered = colors.filter(
    (section) =>
      section.name.toLowerCase().includes(search.toLowerCase()) ||
      section.tokens.some((row) =>
        row.label.toLowerCase().includes(search.toLowerCase())
      )
  );

  return (
    <section className="flex h-full min-h-0 flex-col">
      <div className="px-2 py-3">
        <InputGroup>
          <InputGroup.Addon align="inline-start">
            <Search />
          </InputGroup.Addon>

          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search colors..."
          />
        </InputGroup>
      </div>

      <ScrollArea className="min-h-0 flex-1 px-2 pb-4 **:data-[slot=scroll-area-scrollbar]:hidden">
        {filtered.map((section) => (
          <div key={section.id} className="mb-0.5">
            <CollapsibleProperties
              name={section.name}
              defaultOpen={DEFAULT_OPEN.has(section.id)}
            >
              <div className="ml-2 mt-0.5 space-y-0.5">
                {section.tokens.map((row) => (
                  <ColorRowItem
                    key={row.cssVar}
                    row={row}
                    sectionId={section.id}
                    onChange={updateColor}
                    onModeFocus={onModeFocus}
                  />
                ))}
              </div>
            </CollapsibleProperties>
          </div>
        ))}
      </ScrollArea>
    </section>
  );
}
