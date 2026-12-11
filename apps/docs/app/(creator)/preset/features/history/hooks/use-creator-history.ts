"use client";

import { useEffect } from "react";
import { useStore } from "jotai";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";
import type { CreatorDraft, CreatorDraftContent } from "@creator/features/draft/lib/creator-draft";
import {
  canRedoCreatorAtom,
  canUndoCreatorAtom,
  recordCreatorHistoryAtom,
  redoCreatorAtom,
  startCreatorHistoryAtom,
  resumeCreatorHistoryAtom,
  undoCreatorAtom,
} from "@creator/features/history/state/creator-history";

export function useCreatorHistory(initial?: CreatorDraft, empty?: CreatorDraftContent) {
  const store = useStore();
  useEffect(() => {
    if (initial && empty) store.set(resumeCreatorHistoryAtom, initial, empty);
    else store.set(startCreatorHistoryAtom);
    const unsubscribe = store.sub(creatorDraftContentAtom, () => {
      store.set(recordCreatorHistoryAtom);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (!event.ctrlKey && !event.metaKey) return;
      const key = event.key.toLowerCase();
      const redo = (key === "z" && event.shiftKey) ||
        (key === "y" && !event.shiftKey);
      if (key !== "z" && !redo) return;
      const target = event.target;
      // Preserve native text undo and CodeMirror's independent draft history.
      // An open modal also owns its keyboard interactions.
      if (
        target && "closest" in target &&
        typeof target.closest === "function" &&
        target.closest(
          'input, textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'
        )
      ) return;
      if (
        target && "closest" in target &&
        typeof target.closest === "function" &&
        target.closest('[role="dialog"], [role="alertdialog"]')
      ) {
        // Even with focus on Cancel, browser-native undo can reach the last
        // edited input behind a modal. Block that, not just Creator's history.
        event.preventDefault();
        return;
      }
      if (!store.get(redo ? canRedoCreatorAtom : canUndoCreatorAtom)) return;
      event.preventDefault();
      store.set(redo ? redoCreatorAtom : undoCreatorAtom);
    };
    window.addEventListener("keydown", onKeyDown);
    // The live preview is a same-origin iframe with its own keyboard events.
    const frame = document.querySelector<HTMLIFrameElement>(
      'iframe[title="Preset playground"]'
    );
    let frameWindow: Window | null = null;
    const listenToPreview = () => {
      frameWindow?.removeEventListener("keydown", onKeyDown);
      frameWindow = frame?.contentWindow ?? null;
      frameWindow?.addEventListener("keydown", onKeyDown);
    };
    frame?.addEventListener("load", listenToPreview);
    listenToPreview();
    return () => {
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown);
      frame?.removeEventListener("load", listenToPreview);
      frameWindow?.removeEventListener("keydown", onKeyDown);
    };
  }, [store, initial, empty]);
}
