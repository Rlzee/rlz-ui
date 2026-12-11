"use client";

import type { ReactNode } from "react";
import { useAtomValue } from "jotai";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";
import { SimpleProperties } from "./simple-properties";

export function CreatorExplorer({ children }: { children: ReactNode }) {
  const mode = useAtomValue(creatorModeAtom);
  return mode === "simple" ? null : children;
}

export function CreatorProperties({ children }: { children: ReactNode }) {
  const mode = useAtomValue(creatorModeAtom);
  return mode === "simple" ? <SimpleProperties /> : children;
}
