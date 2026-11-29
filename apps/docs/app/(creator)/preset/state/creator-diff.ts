import { atom } from "jotai";
import type { CreatorDraftContent } from "../lib/creator-draft";

/** Fixed for the session; independent of the bounded undo/redo history. */
export const creatorDiffBaselineAtom = atom<CreatorDraftContent | null>(null);
