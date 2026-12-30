"use client";

import { useAtom, useSetAtom } from "jotai";
import { Tabs } from "@rlzee/ui/components/ui/tabs";
import { Button } from "@rlzee/ui/components/ui/button";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";
import { simpleEditorTabAtom } from "@creator/features/tour/state/creator-tour";
import { EditorHelp } from "@creator/shared/components/visual-choices";
import { PaletteProperties } from "@creator/features/colors/components/palette-properties";
import { DesignProperties } from "@creator/features/foundations/components/design-properties";
import { InfoProperties } from "@creator/features/foundations/components/info-properties";
import { CategoryResetButton } from "./category-reset-button";

export function SimpleProperties() {
  const [activeTab, setActiveTab] = useAtom(simpleEditorTabAtom);
  const setMode = useSetAtom(creatorModeAtom);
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
            value === "info"
          )
            setActiveTab(value);
        }}
        className="min-h-0 flex-1 gap-0"
      >
        <Tabs.List className="mx-3 my-2 shrink-0">
          <Tabs.Tab value="colors">Colors</Tabs.Tab>
          <Tabs.Tab value="design">Design</Tabs.Tab>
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
