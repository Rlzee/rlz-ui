"use client";

import { useMemo } from "react";
import { useAtomValue } from "jotai";
import { useTheme } from "next-themes";
import { useSelectedComponent } from "@/hooks/use-selected-component";
import {
  componentEditsAtom,
  presetBuilderAtom,
} from "@creator/core/state/preset-builder";
import {
  selectedStyleGroupAtom,
  styleGroupsAtom,
} from "@creator/features/style-groups/state/style-group-state";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";

/** The iframe and detached preview always receive the same live design state. */
export function usePlaygroundState(): PlaygroundState {
  const preset = useAtomValue(presetBuilderAtom);
  const edits = useAtomValue(componentEditsAtom);
  const groups = useAtomValue(styleGroupsAtom);
  const selectedGroup = useAtomValue(selectedStyleGroupAtom);
  const [selected] = useSelectedComponent();
  const mode = useAtomValue(creatorModeAtom);
  const { resolvedTheme } = useTheme();
  const selectedId =
    mode === "simple" ? "simple-overview" : selected?.id ?? null;
  return useMemo(
    () => ({
      preset,
      edits,
      groups,
      selectedGroup,
      selected: selectedId === null ? null : { id: selectedId },
      dark: resolvedTheme === "dark",
    }),
    [
      preset,
      edits,
      groups,
      selectedGroup,
      selectedId,
      resolvedTheme,
    ]
  );
}
