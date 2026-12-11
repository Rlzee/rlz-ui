"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  PLAYGROUND_READY,
  PLAYGROUND_STATE,
  type PlaygroundState,
} from "@creator/features/live-preview/lib/playground-state";
import {
  isPlaygroundState,
  PLAYGROUND_DISCONNECTED,
  previewChannelName,
  previewSessionFromHash,
} from "@creator/features/live-preview/lib/detached-preview";

type Connection = {
  state?: PlaygroundState;
  mode: "embedded" | "detached" | "standalone";
  status: "waiting" | "connected" | "disconnected" | "unsupported";
};

/** A preview is a read-only receiver, whether embedded or opened in a new tab. */
export function usePlaygroundConnection() {
  const [connection, setConnection] = useState<Connection>({
    mode: "embedded",
    status: "waiting",
  });
  const requestState = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (window.parent !== window) {
      const onMessage = (event: MessageEvent) => {
        if (
          event.origin === window.location.origin &&
          event.source === window.parent &&
          event.data?.type === PLAYGROUND_STATE &&
          isPlaygroundState(event.data.state)
        ) setConnection({ mode: "embedded", status: "connected", state: event.data.state });
      };
      window.addEventListener("message", onMessage);
      window.parent.postMessage({ type: PLAYGROUND_READY }, window.location.origin);
      return () => window.removeEventListener("message", onMessage);
    }

    const session = previewSessionFromHash(window.location.hash);
    if (!session) {
      setConnection({ mode: "standalone", status: "disconnected" });
      return;
    }
    if (typeof BroadcastChannel === "undefined") {
      setConnection({ mode: "detached", status: "unsupported" });
      return;
    }
    let channel: BroadcastChannel;
    try {
      channel = new BroadcastChannel(previewChannelName(session));
    } catch {
      setConnection({ mode: "detached", status: "unsupported" });
      return;
    }
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const request = () => {
      clearTimeout(timeout);
      setConnection((previous) => ({ ...previous, mode: "detached", status: "waiting" }));
      channel.postMessage({ type: PLAYGROUND_READY });
      // A one-shot connection timeout, not background polling.
      timeout = setTimeout(() => {
        setConnection((previous) => ({ ...previous, status: "disconnected" }));
      }, 5000);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === PLAYGROUND_STATE && isPlaygroundState(event.data.state)) {
        clearTimeout(timeout);
        setConnection({ mode: "detached", status: "connected", state: event.data.state });
      } else if (event.data?.type === PLAYGROUND_DISCONNECTED) {
        clearTimeout(timeout);
        setConnection((previous) => ({ ...previous, mode: "detached", status: "disconnected" }));
      }
    };
    requestState.current = request;
    channel.addEventListener("message", onMessage);
    window.addEventListener("pageshow", request);
    request();
    return () => {
      clearTimeout(timeout);
      requestState.current = null;
      window.removeEventListener("pageshow", request);
      channel.removeEventListener("message", onMessage);
      channel.close();
    };
  }, []);

  const reconnect = useCallback(() => requestState.current?.(), []);
  return { ...connection, reconnect };
}
