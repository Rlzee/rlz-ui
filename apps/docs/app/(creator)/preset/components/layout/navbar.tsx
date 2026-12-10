"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  ensurePresetIdAtom,
  presetBuilderAtom,
  resetPresetAtom,
} from "../../state/preset-builder";

import { Input } from "@rlz/ui/components/ui/input";
import { PresetDialog } from "../export/preset-dialog";
import { CssPreviewDialog } from "../export/css-preview-dialog";
import { InstallDialog } from "../export/install-dialog";
import { Button } from "@rlz/ui/components/ui/button";
import { RefreshCw, ArrowLeft, Undo2, Redo2, CircleHelp } from "lucide-react";
import { creatorTourStepAtom } from "../../state/creator-tour";
import { creatorModeAtom } from "../../state/creator-mode";
import {
  canUndoCreatorAtom,
  canRedoCreatorAtom,
  undoCreatorAtom,
  redoCreatorAtom,
} from "../../state/creator-history";

export function Navbar() {
  const router = useRouter();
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
    <header className="sticky top-0 z-40 w-full shrink-0 bg-transparent px-4 sm:px-6">
      <div className="relative flex h-(--header-height) w-full items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label="Back"
            onClick={() => router.back()}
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
        <nav className="flex shrink-0 items-center gap-1.5">
          <div role="group" aria-label="Creator mode" className="mr-2 flex gap-1 rounded-lg bg-secondary p-1">
            {(["simple", "advanced"] as const).map((value) => (
              <Button key={value} size="sm" variant={mode === value ? "primary" : "ghost"} aria-pressed={mode === value} onClick={() => { setTourStep(null); setMode(value); }}>
                {value === "simple" ? "Simple" : "Advanced"}
              </Button>
            ))}
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Help" title="Replay Creator tour" onClick={() => { setMode("advanced"); setTourStep(0); }}>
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
