"use client";

import { Fragment, useMemo, useState } from "react";
import { useSetAtom } from "jotai";
import { useVisibleAtom } from "@creator/shared/hooks/use-visible-atom";
import { Check, ChevronsUpDown, FileDiff } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { CollapsibleSection } from "@creator/shared/components/collapsible-section";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import {
  creatorDiffBaselineAtom,
  creatorDiffBaselineOriginAtom,
} from "@creator/features/history/state/creator-diff";
import {
  creatorHistoryDiffAtom,
  creatorHistoryDiffEntryIdAtom,
  creatorHistoryRestoreEntryIdAtom,
} from "@creator/features/history/state/creator-history";
import { WorkspacePanelHeader } from "@creator/workspace/components/workspace-panel";
import {
  creatorDiffSections,
  diffBlocks,
  type DiffLine,
  type DiffRow,
  type DiffSection,
} from "@creator/features/history/lib/creator-diff";

function JsonLine({ text }: { text: string }) {
  const tokens = text.split(
    /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null|-?\d+(?:\.\d+)?)\b)/g
  );
  return tokens.map((token, index) => (
    <span
      key={index}
      className={
        /^"/.test(token)
          ? /:\s*$/.test(token)
            ? "text-sky-700 dark:text-sky-300"
            : "text-amber-800 dark:text-amber-200"
          : /^(true|false|null|-?\d)/.test(token)
          ? "text-violet-700 dark:text-violet-300"
          : undefined
      }
    >
      {token}
    </span>
  ));
}

function DiffCell({
  line,
  side,
  changed,
  rowSpan,
}: {
  line?: DiffLine;
  side: "before" | "after";
  changed: boolean;
  rowSpan?: number;
}) {
  return (
    <td
      rowSpan={rowSpan}
      className={`align-top p-0 ${
        side === "before" ? "border-r border-border/60" : ""
      } ${
        !line
          ? "bg-[repeating-linear-gradient(135deg,transparent,transparent_4px,var(--border)_4px,var(--border)_5px)]"
          : changed
          ? side === "before"
            ? "bg-red-500/10"
            : "bg-emerald-500/10"
          : ""
      }`}
    >
      {line && (
        <div className="flex min-h-6">
          <span
            aria-hidden="true"
            className={`w-12 shrink-0 select-none py-0.5 pr-3 text-right ${
              changed
                ? side === "before"
                  ? "text-red-700 dark:text-red-400"
                  : "text-success"
                : "text-muted-foreground"
            }`}
          >
            {line.number}
          </span>
          <span
            aria-hidden="true"
            className="w-4 shrink-0 select-none py-0.5 text-muted-foreground"
          >
            {changed ? (side === "before" ? "−" : "+") : ""}
          </span>
          <code className="min-w-0 whitespace-pre-wrap break-all py-0.5 pr-4">
            <JsonLine text={line.text} />
          </code>
        </div>
      )}
    </td>
  );
}

function Rows({ rows }: { rows: DiffRow[] }) {
  const cell = (index: number, side: "before" | "after") => {
    const row = rows[index]!;
    let rowSpan = 1;
    if (!row[side]) {
      if (index > 0 && !rows[index - 1]![side]) return null;
      // One cell per contiguous gap: the hatch pattern must not restart at
      // every code line, including when the opposite side wraps.
      while (index + rowSpan < rows.length && !rows[index + rowSpan]![side])
        rowSpan++;
    }
    return (
      <DiffCell
        line={row[side]}
        side={side}
        changed={row.kind === "change"}
        rowSpan={rowSpan}
      />
    );
  };
  return rows.map((_, index) => (
    <tr key={index}>
      {cell(index, "before")}
      {cell(index, "after")}
    </tr>
  ));
}

function Section({
  section,
  showAll,
  historical,
}: {
  section: DiffSection;
  showAll: boolean;
  historical: boolean;
}) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const blocks = useMemo(() => diffBlocks(section.rows), [section.rows]);
  return (
    <CollapsibleSection
      header={
        <>
          <FileDiff className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate font-medium">
            {section.title}
          </span>
          <span className="text-xs text-muted-foreground">JSON</span>
          <span className="font-mono text-xs text-success">
            +{section.added}
          </span>
          <span className="font-mono text-xs text-red-700 dark:text-red-400">
            −{section.removed}
          </span>
        </>
      }
    >
      <div className="border-t border-border/60">
        <table className="w-full min-w-180 table-fixed border-collapse font-mono text-xs leading-5">
          <caption className="sr-only">
            {section.title}:{" "}
            {historical
              ? "before and after this action"
              : "reference preset compared with current preset"}
          </caption>
          <thead className="bg-muted/30 text-left text-muted-foreground">
            <tr>
              <th
                scope="col"
                className="border-r border-border/60 px-4 py-2 font-normal"
              >
                {historical ? "Before action" : "Reference"}
              </th>
              <th scope="col" className="px-4 py-2 font-normal">
                {historical ? "After action" : "Current"}
              </th>
            </tr>
          </thead>
          <tbody>
            {blocks.map((block) => (
              <Fragment key={block.id}>
                {block.kind === "context" && !showAll ? (
                  <>
                    <tr>
                      <td colSpan={2} className="bg-muted/40 p-0">
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-4 py-1.5 text-left text-muted-foreground hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
                          aria-expanded={expanded.has(block.id)}
                          onClick={() =>
                            setExpanded((previous) => {
                              const next = new Set(previous);
                              if (next.has(block.id)) next.delete(block.id);
                              else next.add(block.id);
                              return next;
                            })
                          }
                        >
                          <ChevronsUpDown className="size-3.5" />
                          {expanded.has(block.id) ? "Hide" : "Show"}{" "}
                          {block.rows.length} unchanged lines
                        </button>
                      </td>
                    </tr>
                    {expanded.has(block.id) && <Rows rows={block.rows} />}
                  </>
                ) : (
                  <Rows rows={block.rows} />
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </CollapsibleSection>
  );
}

export function DiffPreview({
  onBackToHistory,
  active = true,
}: {
  onBackToHistory: () => void;
  active?: boolean;
}) {
  const baseline = useVisibleAtom(creatorDiffBaselineAtom, active);
  const baselineOrigin = useVisibleAtom(creatorDiffBaselineOriginAtom, active);
  const current = useVisibleAtom(creatorDraftContentAtom, active);
  const comparison = useVisibleAtom(creatorHistoryDiffAtom, active);
  const setHistoryDiffEntry = useSetAtom(creatorHistoryDiffEntryIdAtom);
  const requestRestore = useSetAtom(creatorHistoryRestoreEntryIdAtom);
  const before = comparison?.before ?? baseline;
  const after = comparison?.after ?? current;
  const sections = useMemo(
    () => (before ? creatorDiffSections(before, after) : []),
    [before, after]
  );
  const [showAll, setShowAll] = useState(false);
  const totals = sections.reduce(
    (sum, section) => ({
      added: sum.added + section.added,
      removed: sum.removed + section.removed,
    }),
    { added: 0, removed: 0 }
  );
  return (
    <div
      key={comparison ? `action:${comparison.id}` : "all"}
      className="flex min-h-full min-w-0 flex-col"
    >
      <WorkspacePanelHeader className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            {comparison ? "Action diff" : "Changes"}
            <span className="font-mono text-xs text-success">
              +{totals.added}
            </span>
            <span className="font-mono text-xs text-red-700 dark:text-red-400">
              −{totals.removed}
            </span>
          </h2>
          {comparison && (
            <p className="text-sm">
              {comparison.title}
              <time
                className="ml-2 font-mono text-xs text-muted-foreground"
                dateTime={new Date(comparison.timestamp).toISOString()}
              >
                {new Date(comparison.timestamp).toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </time>
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {sections.length} changed{" "}
            {sections.length === 1 ? "section" : "sections"}{" "}
            {comparison
              ? "in this action. Read-only; your current preset is unchanged."
              : `compared with ${
                  baselineOrigin === "default"
                    ? "the default preset"
                    : "the draft's initial preset"
                }. Preset data, not project files.`}
          </p>
          {!comparison && baselineOrigin === "default" && (
            <p className="mt-1 text-xs text-muted-foreground">
              This older draft has no saved comparison baseline. Your edits are
              preserved.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {comparison && (
            <>
              <Button variant="ghost" size="sm" onClick={onBackToHistory}>
                Back to History
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setHistoryDiffEntry(null)}
              >
                All changes
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!comparison.canRestore}
                onClick={() => requestRestore(comparison.id)}
              >
                Restore this version
              </Button>
            </>
          )}
          {sections.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={showAll}
              onClick={() => setShowAll((value) => !value)}
            >
              {showAll ? "Hide unchanged lines" : "Show unchanged lines"}
            </Button>
          )}
        </div>
      </WorkspacePanelHeader>
      <div
        className={`flex-1 p-3 ${sections.length > 0 ? "min-w-186" : ""}`}
        aria-label="Preset diff"
      >
        {sections.length === 0 ? (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 text-center">
            <div className="rounded-full border bg-muted/30 p-3">
              <Check className="size-5 text-muted-foreground" />
            </div>
            <h3 className="text-sm font-medium">
              {comparison
                ? "No design changes in this action"
                : "No changes yet"}
            </h3>
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
              {comparison
                ? "The before and after snapshots have the same design."
                : "Edit your preset to see what changed. The comparison baseline is kept with your draft, including when you resume it."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sections.map((section) => (
              <Section
                key={section.id}
                section={section}
                showAll={showAll}
                historical={comparison !== null}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
