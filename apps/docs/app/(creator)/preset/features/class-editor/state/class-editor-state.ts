import { atom } from "jotai";
import type { GroupMember } from "@creator/features/style-groups/lib/style-groups";

export type ClassEditorRequest = {
  id: number;
  label: string;
  builtIn: string;
  initial: string;
  status: string;
  member?: GroupMember;
  component?: string;
  onApply: (classes: string) => void;
};

/** Temporary UI state only: never persisted in a preset or localStorage. */
export const classEditorRequestAtom = atom<ClassEditorRequest | null>(null);
