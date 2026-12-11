import { atom } from "jotai";
import type { CreatorHistoryDescription } from "@creator/features/history/lib/creator-history";

/** Consumed once when a compound action commits, so Reset/Import have exact names. */
export const creatorHistoryActionAtom = atom<CreatorHistoryDescription | null>(null);
