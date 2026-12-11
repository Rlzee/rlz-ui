"use client";

import { createContext } from "react";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";

/** Also reaches previews opened through a style group, not just the main Preview. */
export const SourcePreviewAppliedContext = createContext<
  (edits: PlaygroundState["edits"]) => void
>(() => {});
