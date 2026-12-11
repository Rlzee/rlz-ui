"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  PLAYGROUND_READY,
  PLAYGROUND_STATE,
} from "@creator/features/live-preview/lib/playground-state";
import { usePlaygroundState } from "@creator/features/live-preview/hooks/use-playground-state";

/** The frame has its own document: all portals, styles and focus stay on its canvas. */
export function PlaygroundFrame() {
  const frame = useRef<HTMLIFrameElement>(null);
  const state = usePlaygroundState();

  const sync = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: PLAYGROUND_STATE, state },
      window.location.origin
    );
  }, [state]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === PLAYGROUND_READY
      )
        sync();
    }
    window.addEventListener("message", onMessage);
    sync();
    return () => window.removeEventListener("message", onMessage);
  }, [sync]);

  return (
    <iframe
      ref={frame}
      src="/preset/preview"
      title="Preset playground"
      className="min-h-0 w-full flex-1 border-0 bg-background"
      onLoad={sync}
    />
  );
}
