"use client";

import { useRef, useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { AlertDialog } from "@rlz/ui/components/ui/alert-dialog";
import { Button } from "@rlz/ui/components/ui/button";
import { useVisibleAtom } from "../../hooks/use-visible-atom";
import {
  canRedoCreatorAtom,
  creatorHistoryEntriesAtom,
  creatorHistoryRestoreEntryIdAtom,
  restoreCreatorHistoryEntryAtom,
  HISTORY_LIMIT,
} from "../../state/creator-history";

/** A single confirmation dialog is shared by History and the action Diff. */
export function RestoreHistoryVersionDialog() {
  const [id, setId] = useAtom(creatorHistoryRestoreEntryIdAtom);
  const entries = useVisibleAtom(creatorHistoryEntriesAtom, id !== null);
  const hasRedoBranch = useAtomValue(canRedoCreatorAtom);
  const restore = useSetAtom(restoreCreatorHistoryEntryAtom);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  const entry = entries.find((item) => item.id === id);
  const fullscreenElement = typeof document === "undefined" ? null : document.fullscreenElement;

  return (
    <AlertDialog
      open={id !== null}
      onOpenChange={(open) => {
        if (!open) setId(null);
        setError("");
      }}
    >
      <AlertDialog.Content
        initialFocus={cancelRef}
        portalProps={{
          container: fullscreenElement && fullscreenElement instanceof HTMLElement ? fullscreenElement : undefined,
        }}
      >
        <AlertDialog.Title>Restore this version?</AlertDialog.Title>
        <AlertDialog.Description>
          Replace the current preset with this saved version. This creates a
          new history step you can undo. The original Diff reference stays unchanged.
        </AlertDialog.Description>
        <div className="space-y-3 px-6 pb-3">
          {entry ? (
            <div className="rounded-md border bg-muted/20 p-3">
              <p className="text-sm font-medium">{entry.title}</p>
              <p className="mt-1 break-words text-xs text-muted-foreground">{entry.detail}</p>
              <time
                dateTime={new Date(entry.timestamp).toISOString()}
                className="mt-2 block text-xs text-muted-foreground"
              >
                {new Date(entry.timestamp).toLocaleString()}
              </time>
            </div>
          ) : (
            <p role="alert" className="text-sm text-destructive">
              This version is no longer available. Your current preset has not changed.
            </p>
          )}
          {hasRedoBranch && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Restoring starts a new branch and clears the currently undone steps.
              Applied history is kept, within the {HISTORY_LIMIT}-step limit.
            </p>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <AlertDialog.Actions>
          <AlertDialog.Close render={<Button ref={cancelRef} variant="ghost" />}>
            Cancel
          </AlertDialog.Close>
          <Button
            disabled={!entry?.canRestore}
            onClick={() => {
              if (id !== null && !restore(id))
                setError("This version cannot be restored. Your current preset has not changed.");
            }}
          >
            Restore version
          </Button>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog>
  );
}
