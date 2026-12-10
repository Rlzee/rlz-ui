import { atomWithStorage } from "jotai/utils";

// An interface preference, never part of the exported preset or its history.
export const creatorModeAtom = atomWithStorage<"simple" | "advanced">(
  "rlz-creator-mode",
  "advanced"
);
