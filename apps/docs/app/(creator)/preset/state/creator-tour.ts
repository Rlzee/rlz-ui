import { atom } from "jotai";

/** Navigation-only state; never part of the preset or draft history. */
export const creatorTourStepAtom = atom<number | null>(null);
