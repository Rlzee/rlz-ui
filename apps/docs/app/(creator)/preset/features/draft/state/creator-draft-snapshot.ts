import { atom } from "jotai";
import { creatorDraftContentAtom } from "./creator-draft";
import { creatorDiffBaselineAtom, creatorDiffBaselineOriginAtom } from "@creator/features/history/state/creator-diff";
import { creatorHistoryIncompleteAtom, creatorHistorySnapshotAtom } from "@creator/features/history/state/creator-history";

/** One atomic storage record for the design, comparison baseline and undo cursor. */
export const creatorDraftSnapshotAtom = atom((get) => {
  const content = get(creatorDraftContentAtom);
  const baseline = get(creatorDiffBaselineAtom);
  const history = get(creatorHistorySnapshotAtom);
  return {
    ...content,
    review: baseline && history ? {
      baseline,
      baselineOrigin: get(creatorDiffBaselineOriginAtom),
      historyIncomplete: get(creatorHistoryIncompleteAtom),
      history,
    } : undefined,
  };
});
