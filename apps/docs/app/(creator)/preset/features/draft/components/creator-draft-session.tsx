"use client";

import { CreatorTour } from "@creator/features/tour/components/creator-tour";
import { CreatorHome } from "@creator/workspace/components/creator-home";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useStore } from "jotai";
import { selectedComponentAtom } from "@/hooks/use-selected-component";
import { Dialog } from "@rlzee/ui/components/ui/dialog";
import { Button } from "@rlzee/ui/components/ui/button";
import { LoaderCircle } from "lucide-react";
import { findShowcasePreset } from "@/lib/showcase-presets";
import {
  CREATOR_DRAFT_KEY,
  clearLocalDraft,
  readLocalDraft,
  DraftFormatError,
  type CreatorDraft,
  type CreatorDraftContent,
  type DraftStorage,
} from "@creator/features/draft/lib/creator-draft";
import {
  creatorDraftContentAtom,
  draftSaveStatusAtom,
  restoreCreatorDraftAtom,
} from "@creator/features/draft/state/creator-draft";
import {
  importCreatorPresetAtom,
  presetBuilderAtom,
  resetPresetAtom,
} from "@creator/core/state/preset-builder";
import { useCreatorDraftAutosave } from "@creator/features/draft/hooks/use-creator-draft-autosave";
import { useCreatorHistory } from "@creator/features/history/hooks/use-creator-history";
import { simpleEditorTabAtom } from "@creator/features/tour/state/creator-tour";
import { CreatorDraftSessionContext } from "@creator/features/draft/state/creator-draft-session";

type Session = {
  storage?: DraftStorage;
  initial: { raw: string | null; draft?: CreatorDraft };
  empty: CreatorDraftContent;
};

function consumeShowcaseRequest() {
  const url = new URL(window.location.href);
  url.searchParams.delete("preset");
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`
  );
}

function applyShowcasePreset(
  store: ReturnType<typeof useStore>,
  showcase: NonNullable<ReturnType<typeof findShowcasePreset>>
) {
  const current = store.get(presetBuilderAtom);
  store.set(importCreatorPresetAtom, {
    ...structuredClone(showcase.preset),
    id: current.id,
    path: current.path,
    version: current.version,
  });
  consumeShowcaseRequest();
}

/** Persistence starts only after opening a draft or choosing a starting point. */
export function CreatorDraftSession({ children }: { children: ReactNode }) {
  const store = useStore();
  const [session, setSession] = useState<Session>();
  const [candidate, setCandidate] = useState<CreatorDraft | "invalid">();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const initialized = useRef(false);
  const flushDraft = useRef<(() => void) | null>(null);
  const [showcase, setShowcase] =
    useState<ReturnType<typeof findShowcasePreset>>();
  const [replacement, setReplacement] = useState<{
    preset?: NonNullable<ReturnType<typeof findShowcasePreset>>;
  }>();

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const requested = findShowcasePreset(
      new URL(window.location.href).searchParams.get("preset")
    );
    setShowcase(requested);
    store.set(simpleEditorTabAtom, "colors");
    store.set(resetPresetAtom);
    store.set(draftSaveStatusAtom, { state: "empty" });
    const empty = store.get(creatorDraftContentAtom);
    let storage: DraftStorage | undefined;
    let raw: string | null = null;
    try {
      storage = window.localStorage;
      raw = storage.getItem(CREATOR_DRAFT_KEY);
      const initial = readLocalDraft(storage, empty);
      setSession({ storage, initial, empty });
      if (initial.draft) setCandidate(initial.draft);
      else {
        if (requested) applyShowcasePreset(store, requested);
        if (requested) setReady(true);
      }
    } catch (error) {
      setSession({
        storage: error instanceof DraftFormatError ? storage : undefined,
        initial: { raw },
        empty,
      });
      if (error instanceof DraftFormatError) setCandidate("invalid");
      else {
        if (requested) applyShowcasePreset(store, requested);
        store.set(draftSaveStatusAtom, {
          state: "error",
          message:
            "Local storage is unavailable. Export your preset before leaving to keep your changes.",
        });
        if (requested) setReady(true);
      }
    }
  }, [store]);

  const resume = () => {
    if (!candidate || candidate === "invalid") return;
    store.set(restoreCreatorDraftAtom, candidate);
    if (showcase) consumeShowcaseRequest();
    store.set(draftSaveStatusAtom, {
      state: "saved",
      updatedAt: candidate.updatedAt,
    });
    setReady(true);
  };
  const startFresh = (preset = replacement?.preset) => {
    if (!session) return;
    try {
      if (session.storage)
        clearLocalDraft(session.storage, session.initial.raw);
      store.set(resetPresetAtom);
      store.set(simpleEditorTabAtom, "colors");
      if (preset) applyShowcasePreset(store, preset);
      else if (showcase) consumeShowcaseRequest();
      store.set(selectedComponentAtom, null);
      if (session.storage) store.set(draftSaveStatusAtom, { state: "empty" });
      setSession({ ...session, initial: { raw: null } });
      setReady(true);
    } catch {
      setError(
        "The saved draft could not be removed. Reload the page and try again."
      );
    }
  };

  const goHome = () => {
    if (!session || !ready) return;
    flushDraft.current?.();
    if (session.storage) {
      try {
        const latest = readLocalDraft(session.storage, session.empty);
        setCandidate(latest.draft);
        setSession((current) =>
          current
            ? {
                ...current,
                initial: { raw: latest.raw, draft: latest.draft },
              }
            : current
        );
      } catch {
        // Keep the last known candidate if the flush could not be read back.
      }
    }
    setReplacement(undefined);
    setShowcase(undefined);
    setReady(false);
  };

  return (
    <CreatorDraftSessionContext.Provider value={{ goHome }}>
      <div hidden={!ready} inert={!ready} aria-hidden={!ready || undefined}>
        {children}
      </div>
      {ready && session && (
        <ActiveSession session={session} flushRef={flushDraft} />
      )}
      {!ready &&
        (session ? (
          <>
            <div
              inert={!!replacement || !!(showcase && candidate)}
              aria-hidden={
                !!replacement || !!(showcase && candidate) || undefined
              }
            >
              <CreatorHome
                draft={candidate}
                error={error}
                onResume={resume}
                onStart={(preset) => {
                  if (candidate) setReplacement({ preset });
                  else startFresh(preset);
                }}
              />
            </div>
            <Dialog
              open={!!replacement || !!(showcase && candidate)}
              onOpenChange={(open) => {
                if (!open) {
                  setReplacement(undefined);
                  if (showcase) {
                    consumeShowcaseRequest();
                    setShowcase(undefined);
                  }
                }
              }}
            >
              <Dialog.Content showCloseButton={false}>
                <Dialog.Header>
                  <Dialog.Title>
                    {candidate === "invalid"
                      ? "Unable to read your draft"
                      : "Replace your draft?"}
                  </Dialog.Title>
                  <Dialog.Description>
                    {candidate === "invalid"
                      ? "The saved data is invalid or comes from an unsupported version. Starting fresh will remove it."
                      : showcase
                      ? `You have an unfinished preset saved in this browser. Resume it, or replace it with ${showcase.label}. Your saved draft will not be replaced without your confirmation.`
                      : "Starting a new preset will replace the draft saved in this browser. You can resume it instead, or cancel to keep browsing."}
                  </Dialog.Description>
                </Dialog.Header>
                <Dialog.Body>
                  {candidate && candidate !== "invalid" && (
                    <div className="rounded-lg bg-muted/20 p-4">
                      <p className="text-sm font-medium text-foreground">
                        {candidate.preset.name.trim() || "Untitled preset"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {candidate.updatedAt
                          ? `Last saved ${new Date(
                              candidate.updatedAt
                            ).toLocaleString()}`
                          : "Saved by an earlier version of the Creator"}
                      </p>
                    </div>
                  )}
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    Only one draft is kept on this device. Starting fresh
                    deletes the previous draft. Nothing is uploaded or shared.
                  </p>
                  {error && (
                    <p role="alert" className="mt-3 text-xs text-destructive">
                      {error}
                    </p>
                  )}
                </Dialog.Body>
                <Dialog.Footer>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setReplacement(undefined);
                      if (showcase) {
                        consumeShowcaseRequest();
                        setShowcase(undefined);
                      }
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => startFresh(replacement?.preset ?? showcase)}
                  >
                    {replacement?.preset || showcase
                      ? `Start with ${(replacement?.preset ?? showcase)!.label}`
                      : "Start fresh"}
                  </Button>
                  {candidate && candidate !== "invalid" && (
                    <Button onClick={resume} autoFocus>
                      Resume draft
                    </Button>
                  )}
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog>
          </>
        ) : (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm">
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <LoaderCircle className="size-4 animate-spin" /> Opening Creator…
            </p>
          </div>
        ))}
    </CreatorDraftSessionContext.Provider>
  );
}

function ActiveSession({
  session,
  flushRef,
}: {
  session: Session;
  flushRef: { current: (() => void) | null };
}) {
  useCreatorHistory(session.initial.draft, session.empty);
  useCreatorDraftAutosave(
    session.storage,
    session.initial,
    session.empty,
    flushRef
  );
  return <CreatorTour />;
}
