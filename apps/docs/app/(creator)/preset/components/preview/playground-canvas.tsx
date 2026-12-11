"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "@rlz/ui/components/ui/button";
import { WorkspaceScrollArea } from "../layout/workspace-scroll-area";
import { WorkspacePanelHeader } from "../layout/workspace-panel";
import { usePlaygroundCss } from "../../hooks/use-playground-css";
import { usePlaygroundConnection } from "../../hooks/use-playground-connection";
import { foundationCss, themeUtilitiesCss } from "../../lib/preset-css";
import { playgroundCandidates } from "../../lib/playground-tailwind";
import type { PlaygroundState } from "../../lib/playground-state";
import { LivePreview } from "./live-preview";
import { SourcePreviewAppliedContext } from "../../lib/source-preview/applied-context";
import { previewFontUrls } from "../../lib/preview-fonts";
import { usePreviewFonts } from "../../hooks/use-preview-fonts";

export function PlaygroundCanvas() {
  const connection = usePlaygroundConnection();
  const { state, mode, status, reconnect } = connection;

  if (!state)
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center">
        <Eye className="size-6 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-sm font-medium">
          {mode === "standalone"
            ? "Open preview from the Creator"
            : status === "unsupported"
            ? "Live preview is unavailable"
            : status === "disconnected"
            ? "Creator unavailable"
            : "Connecting to the Creator…"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground" role="status">
          {mode === "standalone"
            ? "Use Open preview in the Creator to see your current preset here."
            : status === "unsupported"
            ? "This browser does not support a live preview in a separate tab."
            : status === "disconnected"
            ? "Keep the Creator open, or open a new preview from its toolbar."
            : "Waiting for the current preset. This page does not edit or save your draft."}
        </p>
        {mode === "standalone" ? (
          <Button variant="outline" render={<a href="/preset/create" />}>
            Open Creator
          </Button>
        ) : status === "disconnected" ? (
          <Button variant="outline" onClick={reconnect}>
            Reconnect
          </Button>
        ) : null}
      </div>
    );

  return (
    <CanvasContent
      state={state}
      detached={mode === "detached"}
      status={status}
      onReconnect={reconnect}
    />
  );
}

function CanvasContent({
  state,
  detached,
  status,
  onReconnect,
}: {
  state: PlaygroundState;
  detached: boolean;
  status: "waiting" | "connected" | "disconnected" | "unsupported";
  onReconnect: () => void;
}) {
  const { preset, edits, dark } = state;
  const fontLoadFailed = usePreviewFonts(
    previewFontUrls(preset.recommendations?.typography)
  );
  const [appliedSourceEdits, setAppliedSourceEdits] = useState<
    PlaygroundState["edits"]
  >({});
  // A rejected source update must not strip the classes still used by the last
  // committed components from the next Tailwind compilation.
  const theme = useMemo(() => themeUtilitiesCss(preset), [preset.base]);
  const foundation = useMemo(
    () => foundationCss(preset),
    [preset.base, preset.colors, preset.recommendations]
  );
  const candidateKey = useMemo(
    () =>
      [
        ...new Set([
          ...playgroundCandidates(edits),
          ...playgroundCandidates(appliedSourceEdits),
        ]),
      ]
        .sort()
        .join("\n"),
    [edits, appliedSourceEdits]
  );
  const { css, error } = usePlaygroundCss(theme, candidateKey);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);

  useEffect(() => {
    if (detached)
      document.title = `${preset.name || "Untitled preset"} · Live preview`;
  }, [detached, preset.name]);

  return (
    <>
      <style>{`${foundation}
        html { font-family: var(--font-sans); }
        html, body { height: 100%; overflow: hidden; }
        body { background-color: var(--background); color: var(--foreground); }
        ${
          preset.recommendations?.typography?.fontHeading
            ? `
          :where(h1, h2, h3, h4, h5, h6, legend, [data-slot$="-title"], [data-slot$="-heading"]) {
            font-family: var(--font-heading, var(--font-sans));
          }
        `
            : ""
        }
      `}</style>
      <style>{css}</style>
      <div className="flex h-dvh min-h-0 flex-col">
        {detached && (
          <WorkspacePanelHeader className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-sm font-medium">
                <Eye className="size-4" aria-hidden="true" /> Live preview
              </h1>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {preset.name || "Untitled preset"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <p role="status" className="text-xs text-muted-foreground">
                {status === "connected"
                  ? "Connected · Preview only"
                  : status === "waiting"
                  ? "Reconnecting…"
                  : "Disconnected · Showing the last received preview"}
              </p>
              {status === "disconnected" && (
                <Button variant="outline" size="sm" onClick={onReconnect}>
                  Reconnect
                </Button>
              )}
            </div>
          </WorkspacePanelHeader>
        )}
        <WorkspaceScrollArea>
          {fontLoadFailed && (
            <p role="status" className="border-b p-3 text-xs">
              Selected fonts could not be loaded from Google Fonts. Showing
              fallback fonts; check your connection or browser restrictions.
            </p>
          )}
          {error && (
            <p role="status" className="border-b p-3 text-xs">
              Preview CSS could not be rebuilt. Keeping the last valid styles:{" "}
              {error}
            </p>
          )}
          <SourcePreviewAppliedContext.Provider value={setAppliedSourceEdits}>
            <LivePreview state={state} />
          </SourcePreviewAppliedContext.Provider>
        </WorkspaceScrollArea>
      </div>
    </>
  );
}
