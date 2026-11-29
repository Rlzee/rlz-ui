import { atom } from "jotai";
import type { CreatorDraftContent } from "../lib/creator-draft";

/** Fixed for the draft, including after resume; independent of bounded history. */
export const creatorDiffBaselineAtom = atom<CreatorDraftContent | null>(null);
export const creatorDiffBaselineOriginAtom = atom<"initial" | "default">("initial");
