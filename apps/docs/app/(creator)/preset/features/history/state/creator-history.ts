import { atom } from "jotai";
import type { CreatorDraft, CreatorDraftContent, SavedCreatorHistory } from "@creator/features/draft/lib/creator-draft";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import { presetBuilderAtom, componentEditsAtom } from "@creator/core/state/preset-builder";
import { selectedStyleGroupAtom, styleGroupsAtom } from "@creator/features/style-groups/state/style-group-state";
import { animationSettingsAtom } from "@creator/features/animation/state/animation-state";
import { animationStudioOpenAtom } from "@creator/features/animation/state/animation-panel-state";
import { classEditorRequestAtom } from "@creator/features/class-editor/state/class-editor-state";
import { creatorDiffBaselineAtom, creatorDiffBaselineOriginAtom } from "./creator-diff";
import { creatorHistoryActionAtom } from "./creator-history-action";
import { describeCreatorChange, type CreatorHistoryDescription } from "@creator/features/history/lib/creator-history";

import { HISTORY_LIMIT } from "@creator/features/history/lib/creator-history-limits";
export { HISTORY_LIMIT } from "@creator/features/history/lib/creator-history-limits";
const MERGE_WINDOW = 500;

type HistoryEntry = CreatorHistoryDescription & {
  id: number;
  content: CreatorDraftContent;
  timestamp: number;
};

type History = {
  past: HistoryEntry[];
  present: HistoryEntry | null;
  future: HistoryEntry[];
  nextId: number;
  mergeKey: string | null;
  updatedAt: number;
};

const historyAtom = atom<History>({
  past: [],
  present: null,
  future: [],
  nextId: 1,
  mergeKey: null,
  updatedAt: 0,
});
export const creatorHistoryIncompleteAtom = atom(false);

export const creatorHistorySnapshotAtom = atom((get): SavedCreatorHistory | undefined => {
  const { past, present, future, nextId } = get(historyAtom);
  return present ? { past, present, future, nextId } : undefined;
});

export const canUndoCreatorAtom = atom((get) => get(historyAtom).past.length > 0);
export const canRedoCreatorAtom = atom((get) => get(historyAtom).future.length > 0);

/** Inspection only: never changes the undo cursor or the saved preset. */
export const creatorHistoryDiffEntryIdAtom = atom<number | null>(null);
export const creatorHistoryRestoreEntryIdAtom = atom<number | null>(null);
export const creatorHistoryDiffAtom = atom((get) => {
  const id = get(creatorHistoryDiffEntryIdAtom);
  const history = get(historyAtom);
  if (id === null || !history.present) return null;
  const entries = [...history.past, history.present, ...history.future];
  const index = entries.findIndex((entry) => entry.id === id);
  if (index <= 0 || entries[index]!.kind === "session") return null;
  const { content, ...metadata } = entries[index]!;
  return {
    ...metadata,
    before: entries[index - 1]!.content,
    after: content,
    canRestore: id !== history.present.id &&
      changedPaths(content, history.present.content).length > 0,
  };
});

export const creatorHistoryEntriesAtom = atom((get) => {
  const history = get(historyAtom);
  if (!history.present) return [];
  // The first retained snapshot has no reliable predecessor after truncation.
  const entry = ({ content: _content, ...metadata }: HistoryEntry, status: "applied" | "current" | "undone") =>
    ({
      ...metadata,
      status,
      canViewDiff: metadata.kind !== "session",
      canRestore: status !== "current" &&
        changedPaths(_content, history.present!.content).length > 0,
    });
  return [
    ...history.past.map((item) => entry(item, "applied")),
    entry(history.present, "current"),
    ...history.future.map((item) => entry(item, "undone")),
  ].map((item, index) => ({ ...item, canViewDiff: item.canViewDiff && index > 0 })).reverse();
});

// Only repeated changes to a single leaf (typing, sliders) form one undo step.
// Separate properties and compound actions such as imports remain separate.
function changedPaths(before: unknown, after: unknown, path = ""): string[] {
  if (Object.is(before, after)) return [];
  if (
    before !== null && after !== null &&
    typeof before === "object" && typeof after === "object"
  ) {
    const left = before as Record<string, unknown>;
    const right = after as Record<string, unknown>;
    return [...new Set([...Object.keys(left), ...Object.keys(right)])].flatMap(
      (key) => changedPaths(left[key], right[key], `${path}/${JSON.stringify(key)}`)
    );
  }
  return [path];
}

export const startCreatorHistoryAtom = atom(null, (get, set, now: number = Date.now()) => {
  set(creatorHistoryActionAtom, null);
  set(creatorHistoryDiffEntryIdAtom, null);
  set(creatorHistoryRestoreEntryIdAtom, null);
  set(creatorHistoryIncompleteAtom, false);
  set(creatorDiffBaselineOriginAtom, "initial");
  set(creatorDiffBaselineAtom, get(creatorDraftContentAtom));
  set(historyAtom, {
    past: [],
    present: {
      id: 0,
      content: get(creatorDraftContentAtom),
      kind: "session",
      title: "Session started",
      detail: get(presetBuilderAtom).name || "Untitled preset",
      timestamp: now,
    },
    future: [],
    nextId: 1,
    mergeKey: null,
    updatedAt: 0,
  });
});

/** Resume the same draft, rather than silently starting a new comparison. */
export const resumeCreatorHistoryAtom = atom(
  null,
  (get, set, draft: CreatorDraft, defaultBaseline: CreatorDraftContent) => {
    const review = draft.review;
    set(startCreatorHistoryAtom);
    set(creatorDiffBaselineAtom, review?.baseline ?? defaultBaseline);
    set(creatorDiffBaselineOriginAtom, review?.baselineOrigin ?? "default");
    set(creatorHistoryIncompleteAtom, review?.historyIncomplete ?? true);
    if (review?.history) {
      set(historyAtom, { ...review.history, mergeKey: null, updatedAt: 0 });
    } else {
      // Keep the current preset intact. No fabricated actions for older drafts.
      const history = get(historyAtom);
      set(historyAtom, {
        ...history,
        present: {
          ...history.present!,
          title: "Saved draft resumed",
          timestamp: draft.updatedAt > 0 ? draft.updatedAt : Date.now(),
        },
      });
    }
  }
);

export const recordCreatorHistoryAtom = atom(
  null,
  (get, set, now: number = Date.now()) => {
    const history = get(historyAtom);
    const content = get(creatorDraftContentAtom);
    const action = get(creatorHistoryActionAtom);
    set(creatorHistoryActionAtom, null);
    if (!history.present) return;
    const paths = changedPaths(history.present.content, content);
    if (!paths.length) return;
    const mergeKey = paths.length === 1 ? paths[0]! : null;
    const merge = !action && mergeKey !== null &&
      mergeKey === history.mergeKey &&
      now - history.updatedAt < MERGE_WINDOW &&
      history.future.length === 0;
    set(historyAtom, {
      past: merge
        ? history.past
        : [...history.past, history.present].slice(-HISTORY_LIMIT),
      present: {
        ...(action ?? describeCreatorChange(
          merge ? history.past.at(-1)!.content : history.present.content,
          content
        )),
        id: merge ? history.present.id : history.nextId,
        content,
        timestamp: now,
      },
      future: [],
      nextId: merge ? history.nextId : history.nextId + 1,
      mergeKey: action ? null : mergeKey,
      updatedAt: now,
    });
  }
);

const applyHistoryContentAtom = atom(
  null,
  (get, set, content: CreatorDraftContent) => {
    set(presetBuilderAtom, content.preset);
    set(componentEditsAtom, content.edits);
    set(styleGroupsAtom, content.groups);
    set(animationSettingsAtom, content.animationSettings);
    if (!content.groups.some((group) => group.id === get(selectedStyleGroupAtom)))
      set(selectedStyleGroupAtom, content.groups[0]?.id ?? "");
    // Do not leave a stale editing session pointing at the previous snapshot.
    set(classEditorRequestAtom, null);
    set(animationStudioOpenAtom, false);
  }
);

/** Restore as a new, explicit edit rather than jumping the undo cursor. */
export const restoreCreatorHistoryEntryAtom = atom(
  null,
  (get, set, id: number, now: number = Date.now()) => {
    const history = get(historyAtom);
    if (!history.present) return false;
    const target = [...history.past, history.present, ...history.future]
      .find((entry) => entry.id === id);
    if (!target || target.id === history.present.id ||
        !changedPaths(target.content, history.present.content).length) return false;
    set(creatorHistoryActionAtom, null);
    set(historyAtom, {
      past: [...history.past, history.present].slice(-HISTORY_LIMIT),
      present: {
        id: history.nextId,
        content: target.content,
        kind: "restore",
        title: "Version restored",
        detail: `${target.title} · ${target.content.preset.name || "Untitled preset"}`,
        timestamp: now,
      },
      // Like any new edit, restoring replaces the redo branch, not applied history.
      future: [],
      nextId: history.nextId + 1,
      mergeKey: null,
      updatedAt: 0,
    });
    set(creatorHistoryDiffEntryIdAtom, null);
    set(creatorHistoryRestoreEntryIdAtom, null);
    set(applyHistoryContentAtom, target.content);
    return true;
  }
);

export const undoCreatorAtom = atom(null, (get, set) => {
  const history = get(historyAtom);
  const previous = history.past.at(-1);
  if (!previous || !history.present) return;
  set(historyAtom, {
    ...history,
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    mergeKey: null,
    updatedAt: 0,
  });
  set(applyHistoryContentAtom, previous.content);
});

export const redoCreatorAtom = atom(null, (get, set) => {
  const history = get(historyAtom);
  const next = history.future[0];
  if (!next || !history.present) return;
  set(historyAtom, {
    ...history,
    past: [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: history.future.slice(1),
    mergeKey: null,
    updatedAt: 0,
  });
  set(applyHistoryContentAtom, next.content);
});
