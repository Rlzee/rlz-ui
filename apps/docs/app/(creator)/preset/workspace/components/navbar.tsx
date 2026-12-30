"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  ensurePresetIdAtom,
  presetBuilderAtom,
  resetPresetAtom,
} from "@creator/core/state/preset-builder";

import { Input } from "@rlzee/ui/components/ui/input";
import { PresetDialog } from "@creator/features/export/components/preset-dialog";
import { CssPreviewDialog } from "@creator/features/export/components/css-preview-dialog";
import { InstallDialog } from "@creator/features/export/components/install-dialog";
import { Button } from "@rlzee/ui/components/ui/button";
import { Tabs } from "@rlzee/ui/components/ui/tabs";
import {
  RefreshCw,
  ArrowLeft,
  Undo2,
  Redo2,
  CircleHelp,
  Sparkles,
} from "lucide-react";
import { creatorTourStepAtom } from "@creator/features/tour/state/creator-tour";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";
import { useCreatorDraftSessionControls } from "@creator/features/draft/state/creator-draft-session";
import {
  canUndoCreatorAtom,
  canRedoCreatorAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "@creator/features/history/state/creator-history";

export function Navbar() {
  const router = useRouter();
  const sessionControls = useCreatorDraftSessionControls();
  const resetPreset = useSetAtom(resetPresetAtom);
  const ensurePresetId = useSetAtom(ensurePresetIdAtom);
  const [preset, setPreset] = useAtom(presetBuilderAtom);
  const canUndo = useAtomValue(canUndoCreatorAtom);
  const canRedo = useAtomValue(canRedoCreatorAtom);
  const undo = useSetAtom(undoCreatorAtom);
  const redo = useSetAtom(redoCreatorAtom);
  const setTourStep = useSetAtom(creatorTourStepAtom);
  const [mode, setMode] = useAtom(creatorModeAtom);

  // Landing on the creator always gives the draft its own registry key.
  React.useEffect(() => {
    ensurePresetId();
  }, [ensurePresetId]);

  return (
    <header className="sticky top-0 z-40 w-full shrink-0 bg-secondary px-4 sm:px-6">
      <div className="grid min-h-(--header-height) w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2 xl:h-(--header-height) xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:py-0">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label="Back"
            onClick={() => {
              if (sessionControls) sessionControls.goHome();
              else router.back();
            }}
          >
            <ArrowLeft />
          </Button>
          <Input
            variant="ghost"
            aria-label="Preset name"
            className="w-auto text-lg field-sizing-content min-w-24 max-w-full"
            value={preset.name}
            onChange={(event) =>
              setPreset((prev) => ({ ...prev, name: event.target.value }))
            }
          />
        </div>
        <Tabs
          value={mode}
          onValueChange={(value) => {
            if (value !== "simple" && value !== "advanced") return;
            setTourStep(null);
            setMode(value);
          }}
          className="col-span-2 row-start-2 justify-self-center gap-0 xl:col-span-1 xl:col-start-2 xl:row-start-1"
        >
          <Tabs.List
            aria-label="Creator mode"
            activateOnFocus
            className="gap-1 rounded-lg bg-secondary py-3"
          >
            {(["simple", "advanced"] as const).map((value) => (
              <Tabs.Tab key={value} value={value} className="h-8 px-3">
                {value === "simple" ? "Simple" : "Advanced"}
              </Tabs.Tab>
            ))}
            <Tabs.Tab
              value="ai"
              disabled
              className="h-8 gap-1.5 px-3"
              aria-label="AI editor (coming soon)"
              title="AI editing is coming soon"
            >
              <Sparkles className="size-3.5" /> AI
              <span className="text-[10px] font-normal">Soon</span>
            </Tabs.Tab>
            <Tabs.Indicator variant="underline" />
          </Tabs.List>
        </Tabs>
        <nav className="col-start-2 row-start-1 flex shrink-0 items-center justify-self-end gap-1.5 xl:col-start-3">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Help"
            title={`Replay ${
              mode === "simple" ? "Simple" : "Advanced"
            } Creator tour`}
            onClick={() => setTourStep(0)}
          >
            <CircleHelp />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            title="Undo (Ctrl/Cmd+Z)"
            disabled={!canUndo}
            onClick={() => undo()}
          >
            <Undo2 />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            title="Redo (Ctrl/Cmd+Shift+Z)"
            disabled={!canRedo}
            onClick={() => redo()}
          >
            <Redo2 />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => resetPreset()}>
            <RefreshCw />
            Reset
          </Button>

          <div className="flex items-center gap-1.5" data-creator-tour="export">
            <PresetDialog name={preset.name.trim()} preset={preset} />

            <CssPreviewDialog name={preset.name.trim()} preset={preset} />
            <InstallDialog preset={preset} />
          </div>
        </nav>
      </div>
    </header>
  );
}
