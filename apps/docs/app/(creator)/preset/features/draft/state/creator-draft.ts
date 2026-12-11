import { atom } from "jotai";
import {
  componentEditsAtom,
  presetBuilderAtom,
  ensurePresetIdAtom,
  resetPresetAtom,
} from "@creator/core/state/preset-builder";
import { styleGroupsAtom } from "@creator/features/style-groups/state/style-group-state";
import { animationSettingsAtom } from "@creator/features/animation/state/animation-state";
import type { CreatorDraftContent } from "@creator/features/draft/lib/creator-draft";

export const creatorDraftContentAtom = atom(
  (get): CreatorDraftContent => ({
    preset: get(presetBuilderAtom),
    edits: get(componentEditsAtom),
    groups: get(styleGroupsAtom),
    animationSettings: get(animationSettingsAtom),
  })
);
export const restoreCreatorDraftAtom = atom(
  null,
  (_get, set, content: CreatorDraftContent) => {
    set(resetPresetAtom);
    set(presetBuilderAtom, content.preset);
    set(componentEditsAtom, content.edits);
    set(styleGroupsAtom, content.groups);
    set(animationSettingsAtom, content.animationSettings);
    set(ensurePresetIdAtom);
  }
);
export type DraftSaveStatus =
  | { state: "empty" | "saving" }
  | { state: "saved"; updatedAt: number }
  | { state: "error"; message: string };
export const draftSaveStatusAtom = atom<DraftSaveStatus>({ state: "empty" });
