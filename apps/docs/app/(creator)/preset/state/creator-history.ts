import { atom } from "jotai";
import type { CreatorDraftContent } from "../lib/creator-draft";
import { creatorDraftContentAtom } from "./creator-draft";
import { presetBuilderAtom, componentEditsAtom } from "./preset-builder";
import { selectedStyleGroupAtom, styleGroupsAtom } from "./style-group-state";
import { animationSettingsAtom } from "./animation-state";
import { animationStudioOpenAtom } from "./animation-panel-state";
import { classEditorRequestAtom } from "./class-editor-state";
import { creatorDiffBaselineAtom } from "./creator-diff";

export const HISTORY_LIMIT = 100;
const MERGE_WINDOW = 500;

type History = {
  past: CreatorDraftContent[];
  present: CreatorDraftContent | null;
  future: CreatorDraftContent[];
  mergeKey: string | null;
  updatedAt: number;
};

const historyAtom = atom<History>({
  past: [],
  present: null,
  future: [],
  mergeKey: null,
  updatedAt: 0,
});

export const canUndoCreatorAtom = atom((get) => get(historyAtom).past.length > 0);
export const canRedoCreatorAtom = atom((get) => get(historyAtom).future.length > 0);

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

export const startCreatorHistoryAtom = atom(null, (get, set) => {
  set(creatorDiffBaselineAtom, get(creatorDraftContentAtom));
  set(historyAtom, {
    past: [],
    present: get(creatorDraftContentAtom),
    future: [],
    mergeKey: null,
    updatedAt: 0,
  });
});

export const recordCreatorHistoryAtom = atom(
  null,
  (get, set, now: number = Date.now()) => {
    const history = get(historyAtom);
    const content = get(creatorDraftContentAtom);
    if (!history.present) return;
    const paths = changedPaths(history.present, content);
    if (!paths.length) return;
    const mergeKey = paths.length === 1 ? paths[0]! : null;
    const merge = mergeKey !== null &&
      mergeKey === history.mergeKey &&
      now - history.updatedAt < MERGE_WINDOW &&
      history.future.length === 0;
    set(historyAtom, {
      past: merge
        ? history.past
        : [...history.past, history.present].slice(-HISTORY_LIMIT),
      present: content,
      future: [],
      mergeKey,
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

export const undoCreatorAtom = atom(null, (get, set) => {
  const history = get(historyAtom);
  const previous = history.past.at(-1);
  if (!previous || !history.present) return;
  set(historyAtom, {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    mergeKey: null,
    updatedAt: 0,
  });
  set(applyHistoryContentAtom, previous);
});

export const redoCreatorAtom = atom(null, (get, set) => {
  const history = get(historyAtom);
  const next = history.future[0];
  if (!next || !history.present) return;
  set(historyAtom, {
    past: [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: history.future.slice(1),
    mergeKey: null,
    updatedAt: 0,
  });
  set(applyHistoryContentAtom, next);
});
