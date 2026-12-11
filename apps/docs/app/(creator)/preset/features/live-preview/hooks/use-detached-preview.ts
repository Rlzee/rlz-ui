"use client";

import { useEffect, useRef, useState } from "react";
import { usePlaygroundState } from "./use-playground-state";
import { PLAYGROUND_READY, PLAYGROUND_STATE } from "@creator/features/live-preview/lib/playground-state";
import {
  detachedPreviewHref,
  PLAYGROUND_DISCONNECTED,
  previewChannelName,
} from "@creator/features/live-preview/lib/detached-preview";

/** One private, ephemeral channel per Creator instance; never another draft writer. */
export function useDetachedPreview() {
  const state = usePlaygroundState();
  const latest = useRef(state);
  const channel = useRef<BroadcastChannel | null>(null);
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    latest.current = state;
    channel.current?.postMessage({ type: PLAYGROUND_STATE, state });
  }, [state]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const session = crypto.randomUUID();
    let connection: BroadcastChannel;
    try {
      connection = new BroadcastChannel(previewChannelName(session));
    } catch {
      return;
    }
    channel.current = connection;
    const publish = () => connection.postMessage({
      type: PLAYGROUND_STATE,
      state: latest.current,
    });
    const disconnect = () => connection.postMessage({ type: PLAYGROUND_DISCONNECTED });
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === PLAYGROUND_READY) publish();
    };
    connection.addEventListener("message", onMessage);
    window.addEventListener("pagehide", disconnect);
    window.addEventListener("pageshow", publish);
    setHref(detachedPreviewHref(session));
    return () => {
      window.removeEventListener("pagehide", disconnect);
      window.removeEventListener("pageshow", publish);
      connection.removeEventListener("message", onMessage);
      disconnect();
      connection.close();
      channel.current = null;
    };
  }, []);

  return href;
}
