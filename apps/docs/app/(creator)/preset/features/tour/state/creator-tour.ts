import { atom } from "jotai";
import type { SimpleEditorTab } from "@creator/features/tour/lib/creator-tour";

/** Navigation-only state; never part of the preset or draft history. */
export const creatorTourStepAtom = atom<number | null>(null);
export const simpleEditorTabAtom = atom<SimpleEditorTab>("design");
