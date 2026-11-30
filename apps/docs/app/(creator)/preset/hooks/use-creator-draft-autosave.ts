"use client";

import { useEffect } from "react";
import { useStore } from "jotai";
import {
  clearLocalDraft,
  draftFingerprint,
  writeLocalDraft,
  DraftConflictError,
  type CreatorDraft,
  type CreatorDraftContent,
  type DraftStorage,
} from "../lib/creator-draft";
import {
  draftSaveStatusAtom,
} from "../state/creator-draft";
import { creatorDraftSnapshotAtom } from "../state/creator-draft-snapshot";

export function useCreatorDraftAutosave(
  storage: DraftStorage | undefined,
  initial: { raw: string | null; draft?: CreatorDraft },
  empty: CreatorDraftContent
) {
  const store = useStore();
  useEffect(() => {
    if (!storage) return;
    let raw = initial.raw;
    let createdAt = initial.draft?.createdAt || undefined;
    let lastContent = JSON.stringify(store.get(creatorDraftSnapshotAtom));
    let dirty = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const emptyFingerprint = draftFingerprint(empty);
    const flush = () => {
      clearTimeout(timer);
      if (!dirty) return;
      try {
        const content = store.get(creatorDraftSnapshotAtom);
        const history = content.review?.history;
        const hasHistory = history && (history.past.length > 0 || history.future.length > 0);
        if (draftFingerprint(content) === emptyFingerprint &&
            !hasHistory &&
            (!content.review || draftFingerprint(content.review.baseline) === emptyFingerprint)) {
          clearLocalDraft(storage, raw);
          raw = null;
          createdAt = undefined;
          store.set(draftSaveStatusAtom, { state: "empty" });
        } else {
          const now = Date.now();
          raw = writeLocalDraft(
            storage,
            {
              ...content,
              version: 1,
              createdAt: createdAt ?? now,
              updatedAt: now,
            },
            raw
          );
          createdAt ??= now;
          store.set(draftSaveStatusAtom, { state: "saved", updatedAt: now });
        }
        lastContent = JSON.stringify(content);
        dirty = false;
      } catch (error) {
        store.set(draftSaveStatusAtom, {
          state: "error",
          message:
            error instanceof DraftConflictError
              ? error.message
              : "Local autosave is unavailable. Export your preset before leaving to keep your changes.",
        });
      }
    };
    const unsubscribe = store.sub(creatorDraftSnapshotAtom, () => {
      if (JSON.stringify(store.get(creatorDraftSnapshotAtom)) === lastContent)
        return;
      dirty = true;
      store.set(draftSaveStatusAtom, { state: "saving" });
      clearTimeout(timer);
      timer = setTimeout(flush, 400);
    });
    // A featured preset may already be loaded before this subscription starts.
    // Save that starting point too, so reloading does not lose the imported design.
    if (!initial.draft && draftFingerprint(store.get(creatorDraftSnapshotAtom)) !== emptyFingerprint) {
      dirty = true;
      store.set(draftSaveStatusAtom, { state: "saving" });
      timer = setTimeout(flush, 400);
    }
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [store, storage, initial, empty]);
}
