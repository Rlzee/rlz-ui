"use client";

import { createContext, useContext } from "react";

export type CreatorDraftSessionControls = {
  goHome: () => void;
};

export const CreatorDraftSessionContext =
  createContext<CreatorDraftSessionControls | null>(null);

export function useCreatorDraftSessionControls() {
  return useContext(CreatorDraftSessionContext);
}
