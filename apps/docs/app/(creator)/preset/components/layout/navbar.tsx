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
import { RefreshCw, ArrowLeft, Undo2, Redo2 } from "lucide-react";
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
            unstyled
            aria-label="Preset name"
            className="text-lg field-sizing-content min-w-24 max-w-full"
            value={preset.name}
            onChange={(event) =>
              setPreset((prev) => ({ ...prev, name: event.target.value }))
            }
          />
        </div>
        <nav className="flex shrink-0 items-center gap-1.5">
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
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => resetPreset()}>
              <RefreshCw />
              Reset
            </Button>

            <PresetDialog name={preset.name.trim()} preset={preset} />

            <CssPreviewDialog name={preset.name.trim()} preset={preset} />
          </div>
          <InstallDialog preset={preset} />
        </nav>
      </div>
    </header>
  );
}
