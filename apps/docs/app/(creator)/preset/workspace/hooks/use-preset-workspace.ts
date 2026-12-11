"use client";

import { useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import type { CreatorAnimation } from "@creator/features/animation/lib/animation-model";
import { updatePartAnimationAtom } from "@creator/features/animation/state/animation-actions";
import {
  animationPhaseAtom,
  animationSettingKey,
  animationSettingsAtom,
} from "@creator/features/animation/state/animation-state";
import { animationStudioOpenAtom } from "@creator/features/animation/state/animation-panel-state";
import { classEditorRequestAtom } from "@creator/features/class-editor/state/class-editor-state";
import { creatorHistoryDiffEntryIdAtom } from "@creator/features/history/state/creator-history";
import { useAnimationPart } from "@creator/features/animation/hooks/use-animation-part";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";

export function usePresetWorkspace() {
  const mode = useAtomValue(creatorModeAtom);
  const { slug, partName, selectedPart } = useAnimationPart();
  const [studioOpen, setStudioOpen] = useAtom(animationStudioOpenAtom);
  const [classRequest, setClassRequest] = useAtom(classEditorRequestAtom);
  const [phase, setPhase] = useAtom(animationPhaseAtom);
  const settings = useAtomValue(animationSettingsAtom);
  const updateAnimation = useSetAtom(updatePartAnimationAtom);
  const setHistoryDiffEntry = useSetAtom(creatorHistoryDiffEntryIdAtom);
  const [applyError, setApplyError] = useState("");
  const [diffOpen, setDiffOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [reviewTab, setReviewTab] = useState<"diff" | "history" | "code" | null>(null);

  const closeStudio = () => {
    setApplyError("");
    setStudioOpen(false);
  };
  const closeClasses = () => setClassRequest(null);

  // Class editing takes priority when opened from a properties field.
  const activeTab = mode === "simple"
    ? reviewTab ?? "preview"
    : classRequest
    ? "classes"
    : studioOpen
    ? "animation"
    : reviewTab
    ? reviewTab
    : "preview";

  function changeTab(next: unknown) {
    switch (next) {
      case "preview":
        setReviewTab(null);
        closeClasses();
        closeStudio();
        break;
      case "animation":
        setReviewTab(null);
        closeClasses();
        setStudioOpen(true);
        break;
      case "classes":
        setReviewTab(null);
        closeStudio();
        break;
      case "diff":
        closeClasses();
        closeStudio();
        setDiffOpen(true);
        setReviewTab("diff");
        break;
      case "history":
        closeClasses();
        closeStudio();
        setHistoryOpen(true);
        setReviewTab("history");
        break;
      case "code":
        closeClasses();
        closeStudio();
        setCodeOpen(true);
        setReviewTab("code");
        break;
    }
  }

  function applyAnimation(animation: CreatorAnimation) {
    try {
      if (!slug)
        throw new Error("Select a component before applying an animation.");
      if (!selectedPart)
        throw new Error("This component has no editable parts.");

      updateAnimation({
        slug,
        part: selectedPart.name,
        phase,
        mode: "custom",
        animation,
      });
      closeStudio();
    } catch (error) {
      setApplyError(
        error instanceof Error ? error.message : "Unable to apply animation."
      );
    }
  }

  return {
    activeTab,
    changeTab,
    studioOpen,
    classRequest,
    diffOpen,
    openDiff: () => {
      setHistoryDiffEntry(null);
      changeTab("diff");
    },
    openHistoryDiff: (id: number) => {
      setHistoryDiffEntry(id);
      changeTab("diff");
    },
    closeDiff: () => {
      setHistoryDiffEntry(null);
      setDiffOpen(false);
      if (reviewTab === "diff") setReviewTab(null);
    },
    historyOpen,
    codeOpen,
    openCode: () => changeTab("code"),
    closeCode: () => {
      setCodeOpen(false);
      if (reviewTab === "code") setReviewTab(null);
    },
    openHistory: () => changeTab("history"),
    closeHistory: () => {
      setHistoryOpen(false);
      if (reviewTab === "history") setReviewTab(null);
    },
    closeStudio,
    closeClasses,
    phase,
    setPhase,
    applyError,
    applyAnimation,
    studioKey: `${slug}:${partName}:${phase}:${studioOpen}`,
    animation: settings[animationSettingKey(slug, partName, phase)]?.animation,
  };
}
