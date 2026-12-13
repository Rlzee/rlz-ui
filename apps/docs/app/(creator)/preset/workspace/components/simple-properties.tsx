"use client";

import { useState } from "react";
import { useAtom, useSetAtom } from "jotai";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Button } from "@rlz/ui/components/ui/button";
import { ScrollArea } from "@rlz/ui/components/ui/scroll-area";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";
import { simpleEditorTabAtom } from "@creator/features/tour/state/creator-tour";
import { EditorHelp } from "@creator/shared/components/visual-choices";
import { ComponentGroupProperties } from "@creator/features/components/components/component-group-properties";
import { PaletteProperties } from "@creator/features/colors/components/palette-properties";
import { DesignProperties } from "@creator/features/foundations/components/design-properties";
import { InfoProperties } from "@creator/features/foundations/components/info-properties";
import { ComponentCatalogue } from "@creator/features/components/components/component-catalogue";
import { CategoryResetButton } from "./category-reset-button";
import {
  COMPONENT_CHOICES,
  selectedComponentMembers,
} from "@creator/features/components/lib/component-families";

const controls = ["button", "input"];

export function SimpleProperties() {
  const [activeTab, setActiveTab] = useAtom(simpleEditorTabAtom);
  const setMode = useSetAtom(creatorModeAtom);
  const [targets, setTargets] = useState<string[]>(controls);
  const selected = COMPONENT_CHOICES.filter((item) =>
    targets.includes(item.id)
  );
  const selection = selectedComponentMembers(targets);
  const members = selection;
  const choose = (next: string[]) => {
    setTargets(next);
  };
  return (
    <aside
      aria-label="Simple editor"
      data-creator-tour="simple-properties"
      className="flex h-full min-h-0 w-(--creator-properties-width) shrink-0 flex-col border-l bg-background"
    >
      <header className="flex h-11 shrink-0 items-center justify-between border-b px-4">
        <h2 className="text-sm font-medium">Design editor</h2>
        <div className="flex items-center gap-1">
          <CategoryResetButton category={activeTab} />
          <EditorHelp text="Visual choices write ordinary preset edits. Switch to Advanced any time. Reset restores the active category after confirmation. Undo restores changes, including category resets, recipes and generated palettes." />
        </div>
      </header>
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (
            value === "design" ||
            value === "colors" ||
            value === "components" ||
            value === "info"
          )
            setActiveTab(value);
        }}
        className="min-h-0 flex-1 gap-0"
      >
        <Tabs.List className="mx-3 my-2 shrink-0">
          <Tabs.Tab value="colors">Colors</Tabs.Tab>
          <Tabs.Tab value="design">Design</Tabs.Tab>
          <Tabs.Tab value="components">Components</Tabs.Tab>
          <Tabs.Tab value="info">Info</Tabs.Tab>
          <Tabs.Indicator />
        </Tabs.List>
        <Tabs.Panel
          value="design"
          data-creator-tour="simple-design"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <DesignProperties />
          </ScrollArea>
        </Tabs.Panel>
        <Tabs.Panel
          value="colors"
          data-creator-tour="simple-colors"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <PaletteProperties />
        </Tabs.Panel>
        <Tabs.Panel
          value="info"
          data-creator-tour="simple-info"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <InfoProperties />
          </ScrollArea>
        </Tabs.Panel>
        <Tabs.Panel
          value="components"
          data-creator-tour="simple-components"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <div className="space-y-4 px-4 pb-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium">Component selection</h3>
                <EditorHelp text="Buttons styles Buttons and Selects together. Fields styles Inputs, Text areas, Comboboxes and Autocomplete together. Individual exceptions are available in Advanced. Other components built from these families may also inherit their styles." />
              </div>
              <div
                role="group"
                aria-label="Component selection shortcuts"
                className="flex flex-wrap gap-1"
              >
                {[
                  {
                    label: "Controls",
                    values: COMPONENT_CHOICES.filter(
                      (target) => target.family === "Controls"
                    ).map((target) => target.id),
                  },
                  {
                    label: "Selection",
                    values: COMPONENT_CHOICES.filter(
                      (target) => target.family === "Selection"
                    ).map((target) => target.id),
                  },
                  {
                    label: "Surfaces",
                    values: COMPONENT_CHOICES.filter(
                      (target) => target.family === "Surfaces"
                    ).map((target) => target.id),
                  },
                  {
                    label: "All",
                    values: COMPONENT_CHOICES.map((target) => target.id),
                  },
                  { label: "None", values: [] },
                ].map(({ label, values }) => (
                  <Button
                    key={label}
                    size="sm"
                    variant="outline"
                    onClick={() => choose(values)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <ComponentCatalogue selected={targets} onChange={choose} />
              <p role="status" className="text-xs text-muted-foreground">
                {members.length
                  ? `${selected.length} ${
                      selected.length === 1 ? "selection" : "selections"
                    } · ${
                      new Set(members.map(({ component }) => component)).size
                    } components affected`
                  : "Select at least one component to start."}
              </p>
              {selected.some(({ members }) => members.length > 1) && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Family changes apply to every included control. Use Advanced
                  for individual exceptions. Other components built from these
                  controls may inherit changes.
                </p>
              )}
              <ComponentGroupProperties selected={targets} />
            </div>
          </ScrollArea>
        </Tabs.Panel>
      </Tabs>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2">
        <span className="text-xs text-muted-foreground">
          Need more control?
        </span>
        <Button size="sm" variant="ghost" onClick={() => setMode("advanced")}>
          Advanced editor →
        </Button>
      </footer>
    </aside>
  );
}
