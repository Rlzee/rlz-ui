"use client";

import { ModeSwitcher } from "@/components/mode-switcher";
import { useVisibleAtom } from "../hooks/use-visible-atom";
import dynamic from "next/dynamic";
import { Button } from "@rlz/ui/components/ui/button";
import { Select } from "@rlz/ui/components/ui/select";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Menu } from "@rlz/ui/components/ui/menu";
import { Tooltip } from "@rlz/ui/components/ui/tooltip";
import {
  Eye,
  FileDiff,
  FileCode,
  History,
  Maximize,
  Minimize,
  Plus,
  // SquareMousePointer,
  X,
} from "lucide-react";
import { usePlaygroundFullscreen } from "../hooks/use-playground-fullscreen";
import { usePresetWorkspace } from "../hooks/use-preset-workspace";
import { PlaygroundFrame } from "./preview/playground-frame";
import { OpenDocsButton } from "./preview/open-docs-button";
import { OpenPreviewButton } from "./preview/open-preview-button";
import { RestoreHistoryVersionDialog } from "./preview/restore-history-version-dialog";
import { WorkspacePanel } from "./layout/workspace-panel";
import { creatorHistoryDiffAtom } from "../state/creator-history";

const AnimationStudio = dynamic(() => import("./editors/animation-studio/animation-studio").then((m) => m.AnimationStudio));
const ClassEditorPanel = dynamic(() => import("./editors/class-editor/class-editor-panel").then((m) => m.ClassEditorPanel));
const DiffPreview = dynamic(() => import("./preview/diff-preview").then((m) => m.DiffPreview));
const HistoryPreview = dynamic(() => import("./preview/history-preview").then((m) => m.HistoryPreview));
const GeneratedCodePreview = dynamic(() => import("./preview/generated-code-preview").then((m) => m.GeneratedCodePreview));

export function PresetWorkspace() {
  const { isFullscreen, toggleFullscreen } = usePlaygroundFullscreen();
  const {
    activeTab,
    changeTab,
    studioOpen,
    classRequest,
    diffOpen,
    openDiff,
    closeDiff,
    historyOpen,
    codeOpen,
    openCode,
    closeCode,
    openHistory,
    openHistoryDiff,
    closeHistory,
    closeStudio,
    closeClasses,
    phase,
    setPhase,
    applyError,
    applyAnimation,
    studioKey,
    animation,
  } = usePresetWorkspace();
  const historyDiff = useVisibleAtom(creatorHistoryDiffAtom, activeTab === "diff");

  return (
    <Tabs
      className="min-h-0 min-w-0 flex-1 gap-0"
      value={activeTab}
      onValueChange={changeTab}
    >
      <header className="flex min-w-0 shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <div data-creator-tour="history" className="flex min-w-0 items-center gap-1 rounded-md bg-secondary p-0.5">
          <Menu>
            <Menu.Trigger render={<Button size="sm" variant="outline" />}>
              <Plus /> Add
            </Menu.Trigger>
            <Menu.Content positionerProps={{ align: "start" }}>
              <Menu.Item onClick={openCode}>
                <FileCode /> Code
              </Menu.Item>
              <Menu.Item onClick={openDiff}>
                <FileDiff /> Diff
              </Menu.Item>
              <Menu.Item onClick={openHistory}>
                <History /> History
              </Menu.Item>
            </Menu.Content>
          </Menu>
          <Tabs.List className="min-w-0 overflow-x-auto items-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Tabs.Tab
              value="preview"
              className={`gap-1.5 ${activeTab === "preview" ? "mr-0.5" : ""}`}
            >
              <Eye aria-hidden="true" className="size-3.5" /> Preview
            </Tabs.Tab>
            {studioOpen && (
              <Tabs.Tab value="animation" className="gap-1.5 mr-0.5">
                Animation Studio
              </Tabs.Tab>
            )}
            {classRequest && (
              <Tabs.Tab value="classes" className="gap-1.5 mr-0.5">
                Class Editor
              </Tabs.Tab>
            )}
            {diffOpen && (
              <Tabs.Tab value="diff" className="gap-1.5 mr-0.5">
                <FileDiff className="size-3.5" /> Diff
              </Tabs.Tab>
            )}
            {historyOpen && (
              <Tabs.Tab value="history" className="gap-1.5 mr-0.5">
                <History className="size-3.5" /> History
              </Tabs.Tab>
            )}
            {codeOpen && (
              <Tabs.Tab value="code" className="gap-1.5 mr-0.5">
                <FileCode className="size-3.5" /> Code
              </Tabs.Tab>
            )}
            <Tabs.Indicator className="h-8" />
          </Tabs.List>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {activeTab === "animation" ? (
            <>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>Phase</span>
                <Select
                  value={phase}
                  onValueChange={(next) => {
                    if (next === "enter" || next === "exit") setPhase(next);
                  }}
                >
                  <Select.Trigger
                    size="xs"
                    className="max-w-20"
                    aria-label="Animation phase"
                  >
                    <Select.Value>
                      {phase === "enter" ? "Enter" : "Exit"}
                    </Select.Value>
                    <Select.Icon />
                  </Select.Trigger>
                  <Select.Content
                    positionerProps={{ align: "end", className: "z-[60]" }}
                  >
                    <Select.List>
                      <Select.Item value="enter">
                        <Select.ItemIndicator />
                        <Select.ItemText>Enter</Select.ItemText>
                      </Select.Item>
                      <Select.Item value="exit">
                        <Select.ItemIndicator />
                        <Select.ItemText>Exit</Select.ItemText>
                      </Select.Item>
                    </Select.List>
                  </Select.Content>
                </Select>
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Close Animation Studio"
                onClick={closeStudio}
              >
                <X />
              </Button>
            </>
          ) : activeTab === "classes" ? (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Close Class Editor"
              onClick={closeClasses}
            >
              <X />
            </Button>
          ) : activeTab === "code" ? (
            <Button type="button" size="icon-sm" variant="ghost" aria-label="Close Code" onClick={closeCode}>
              <X />
            </Button>
          ) : activeTab === "diff" ? (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Close Diff"
              onClick={closeDiff}
            >
              <X />
            </Button>
          ) : activeTab === "history" ? (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Close History"
              onClick={closeHistory}
            >
              <X />
            </Button>
          ) : (
            <>
              <Tooltip.Provider delay={0} closeDelay={0}>
                <Tooltip
                  triggerRender={<span className="inline-flex" />}
                  popupContent="Toggle theme · Press D"
                  popupProps={{ positionerProps: { side: "bottom" } }}
                >
                  <ModeSwitcher />
                </Tooltip>
                <OpenDocsButton />
                {/* Inspector reserved for a future multi-component preview.
                <Tooltip
                  triggerRender={
                    <Button variant="ghost" size="sm">
                      <SquareMousePointer />
                    </Button>
                  }
                  popupContent="Inspector"
                  popupProps={{ positionerProps: { side: "bottom" } }}
                /> */}
              </Tooltip.Provider>
            </>
          )}
          <OpenPreviewButton visible={activeTab === "preview"} />
          <Tooltip.Provider delay={0} closeDelay={0}>
            <Tooltip
              triggerRender={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={toggleFullscreen}
                  aria-label="Toggle full screen"
                >
                  {isFullscreen ? <Minimize /> : <Maximize />}
                </Button>
              }
              popupContent={isFullscreen ? "Exit full screen" : "Full screen"}
              popupProps={{ positionerProps: { side: "bottom" } }}
            />
          </Tooltip.Provider>
        </div>
      </header>
      <WorkspacePanel value="preview" keepMounted scroll="managed">
        <PlaygroundFrame />
      </WorkspacePanel>
      {studioOpen && (
        <WorkspacePanel value="animation" scroll="managed">
          {applyError && (
            <p role="alert" className="px-4 py-2 text-sm text-destructive">
              {applyError}
            </p>
          )}
          <AnimationStudio
            key={studioKey}
            value={animation}
            onCancel={closeStudio}
            onApply={applyAnimation}
          />
        </WorkspacePanel>
      )}
      {classRequest && (
        <WorkspacePanel value="classes" scroll="managed">
          <ClassEditorPanel onClose={closeClasses} />
        </WorkspacePanel>
      )}
      {diffOpen && (
        <WorkspacePanel
          key={historyDiff ? `action:${historyDiff.id}` : "all"}
          value="diff"
          keepMounted
        >
          <DiffPreview active={activeTab === "diff"} onBackToHistory={openHistory} />
        </WorkspacePanel>
      )}
      {historyOpen && (
        <WorkspacePanel value="history" keepMounted>
          <HistoryPreview active={activeTab === "history"} onViewDiff={openHistoryDiff} />
        </WorkspacePanel>
      )}
      {codeOpen && (
        <WorkspacePanel value="code" keepMounted>
          <GeneratedCodePreview active={activeTab === "code"} />
        </WorkspacePanel>
      )}
      <RestoreHistoryVersionDialog />
    </Tabs>
  );
}
