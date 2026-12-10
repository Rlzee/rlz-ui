"use client";

import type { ReactNode } from "react";
import { useAtomValue } from "jotai";
import { creatorModeAtom } from "../../state/creator-mode";
import { SimpleProperties } from "../properties/simple-properties";

export function CreatorExplorer({ children }: { children: ReactNode }) {
  const mode = useAtomValue(creatorModeAtom);
  return mode === "simple" ? null : children;
}

export function CreatorProperties({ children }: { children: ReactNode }) {
  const mode = useAtomValue(creatorModeAtom);
  return mode === "simple" ? <SimpleProperties /> : children;
}
