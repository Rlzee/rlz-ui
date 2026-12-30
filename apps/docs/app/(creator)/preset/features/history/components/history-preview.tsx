"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useVisibleAtom } from "@creator/shared/hooks/use-visible-atom";
import {
  Box,
  Clapperboard,
  Flag,
  FileDiff,
  History,
  Layers,
  Palette,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import type { CreatorHistoryDescription } from "@creator/features/history/lib/creator-history";
import { Button } from "@rlzee/ui/components/ui/button";
import { WorkspacePanelHeader } from "@creator/workspace/components/workspace-panel";
import {
  creatorHistoryEntriesAtom,
  creatorHistoryIncompleteAtom,
  creatorHistoryRestoreEntryIdAtom,
  HISTORY_LIMIT,
} from "@creator/features/history/state/creator-history";

const icons: Record<CreatorHistoryDescription["kind"], typeof History> = {
  session: Flag,
  info: Pencil,
  colors: Palette,
  base: SlidersHorizontal,
  component: Box,
  groups: Layers,
  animation: Clapperboard,
  reset: RotateCcw,
  import: Upload,
  preset: SlidersHorizontal,
  restore: RotateCcw,
};

export function HistoryPreview({
  onViewDiff,
  active = true,
}: {
  onViewDiff: (id: number) => void;
  active?: boolean;
}) {
  const entries = useVisibleAtom(creatorHistoryEntriesAtom, active);
  const incomplete = useAtomValue(creatorHistoryIncompleteAtom);
  const requestRestore = useSetAtom(creatorHistoryRestoreEntryIdAtom);
  const actions = entries.filter((entry) => entry.kind !== "session").length;
  return (
    <div className="flex min-h-full min-w-0 flex-col">
      <WorkspacePanelHeader className="space-y-1 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          History
          <span className="rounded-md bg-muted/40 px-1.5 py-0.5 text-xs font-normal text-muted-foreground">
            {actions} {actions === 1 ? "action" : "actions"}
          </span>
        </h2>
        <p className="text-xs text-muted-foreground">
          Latest first · Up to {HISTORY_LIMIT} undo steps · Saved with this
          draft
        </p>
        {incomplete && (
          <p className="text-xs text-muted-foreground">
            Earlier history is unavailable for this draft. Your preset is
            intact; new actions will be saved.
          </p>
        )}
      </WorkspacePanelHeader>
      <div className="flex-1 p-4">
        {actions === 0 && (
          <div className="mb-5 rounded-lg border border-dashed bg-muted/10 px-4 py-5 text-center">
            <History className="mx-auto mb-2 size-5 text-muted-foreground" />
            <h3 className="text-sm font-medium">
              {incomplete ? "No recorded actions yet" : "No changes yet"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Your edits will appear here with their time and return when you
              resume this draft.
            </p>
          </div>
        )}
        <ol aria-label="Draft actions" className="mx-auto max-w-4xl">
          {entries.map((entry, index) => {
            const Icon = icons[entry.kind];
            const current = entry.status === "current";
            const undone = entry.status === "undone";
            const time = new Date(entry.timestamp);
            return (
              <li
                key={entry.id}
                data-history-entry={entry.id}
                aria-current={current ? "step" : undefined}
                className={`relative flex gap-3 pb-5 last:pb-0 ${
                  undone ? "opacity-50" : ""
                }`}
              >
                {index < entries.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-4 top-9 w-px bg-border/50"
                  />
                )}
                <div
                  className={`relative flex size-8 shrink-0 items-center justify-center rounded-full ${
                    current
                      ? "bg-primary/10 text-primary"
                      : "bg-muted/30 text-muted-foreground"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </div>
                <div
                  className={`min-w-0 flex-1 rounded-lg border px-3 py-2.5 ${
                    current
                      ? "border-primary/25 bg-primary/5"
                      : "border-border/60 bg-background"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <h3 className="text-sm font-medium">{entry.title}</h3>
                      {(current || undone) && (
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] ${
                            current
                              ? "border-primary/20 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {current ? "Current" : "Undone"}
                        </span>
                      )}
                    </div>
                    <time
                      dateTime={time.toISOString()}
                      title={time.toLocaleString()}
                      className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground"
                    >
                      {time.toLocaleTimeString(undefined, {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </time>
                  </div>
                  <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                    {entry.detail}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    {entry.kind !== "session" && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!entry.canViewDiff}
                        title={
                          entry.canViewDiff
                            ? `View changes: ${entry.title}`
                            : "The preceding step is no longer available"
                        }
                        onClick={() => onViewDiff(entry.id)}
                      >
                        <FileDiff /> View Diff
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!entry.canRestore}
                      title={entry.canRestore ? "Restore this version as a new history step" : "This version is already current"}
                      onClick={() => requestRestore(entry.id)}
                    >
                      <RotateCcw /> Restore this version
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
