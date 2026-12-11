"use client";

import { useEffect, useRef, useState } from "react";
import type { TailwindSources } from "@creator/features/live-preview/lib/playground-tailwind";

let sources: Promise<TailwindSources> | undefined;
function loadSources() {
  sources ??= fetch("/preset/preview/styles")
    .then((response) => {
      if (!response.ok)
        throw new Error("Unable to load the preview stylesheet sources.");
      return response.json() as Promise<TailwindSources>;
    })
    .catch((error) => {
      sources = undefined;
      throw error;
    });
  return sources;
}

export function usePlaygroundCss(theme: string, candidateKey: string) {
  const [css, setCss] = useState("");
  const [error, setError] = useState("");
  const worker = useRef<Worker | null>(null);
  const revision = useRef(0);
  const sourcesSent = useRef(false);

  useEffect(() => {
    const instance = new Worker("/preset/preview/worker", {
      type: "module",
      name: "rlz-preview-css",
    });
    worker.current = instance;
    sourcesSent.current = false;
    instance.onmessage = (event: MessageEvent<{ id: number; css?: string; error?: string }>) => {
      if (event.data.id !== revision.current) return;
      if (event.data.error) setError(event.data.error);
      else {
        setCss(event.data.css ?? "");
        setError("");
      }
    };
    instance.onerror = () => setError("Unable to start the preview CSS worker. Reload to try again.");
    return () => {
      instance.terminate();
      worker.current = null;
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    const id = ++revision.current;
    // Class editors can generate several intermediate drafts while typing.
    const timer = window.setTimeout(async () => {
      try {
        const loaded = await loadSources();
        if (disposed || !worker.current) return;
        worker.current.postMessage({
          id,
          sources: sourcesSent.current ? undefined : loaded,
          theme,
          candidates: candidateKey ? candidateKey.split("\n") : [],
        });
        sourcesSent.current = true;
      } catch (reason) {
        if (!disposed) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to build preview CSS."
          );
        }
      }
    }, 100);

    return () => {
      disposed = true;
      window.clearTimeout(timer);
    };
  }, [theme, candidateKey]);

  return { css, error };
}
