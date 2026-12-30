"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Monitor } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import {
  CREATOR_MIN_WIDTH,
  CREATOR_VIEWPORT_QUERY,
} from "@creator/workspace/lib/creator-viewport";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(CREATOR_VIEWPORT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const readViewport = () => window.matchMedia(CREATOR_VIEWPORT_QUERY).matches;
const serverViewport = () => null;

/** Do not mount the editor/storage session on a small initial viewport. */
export function CreatorViewportGate({ children }: { children: ReactNode }) {
  const supported = useSyncExternalStore<boolean | null>(
    subscribe,
    readViewport,
    serverViewport
  );
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (supported) setEntered(true);
  }, [supported]);

  return (
    <>
      {(entered || supported) && (
        <div hidden={supported === false} inert={supported === false}>
          {children}
        </div>
      )}
      {!supported && (
        <main className="fixed inset-0 z-[2147483647] flex overflow-y-auto bg-secondary p-6">
          <section className="m-auto w-full max-w-md shrink-0 p-6 text-center">
            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-lg bg-muted/30">
              <Monitor
                className="size-6 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            {supported === null ? (
              <p role="status" className="text-sm text-muted-foreground">
                Preparing the Creator…
              </p>
            ) : (
              <>
                <h1 className="text-xl font-medium">
                  The Creator needs a wider screen
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Open the Creator on a computer or enlarge your browser window
                  to at least {CREATOR_MIN_WIDTH} px to use the editor
                  comfortably.
                </p>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {entered
                    ? "Your session is preserved. Enlarge the window to pick up exactly where you left off."
                    : "Any draft saved in this browser is untouched. Documentation and preview pages remain available on smaller screens."}
                </p>
                {!entered && (
                  <Button
                    className="mt-5"
                    variant="outline"
                    render={<a href="/docs" />}
                  >
                    Browse documentation
                  </Button>
                )}
              </>
            )}
          </section>
        </main>
      )}
    </>
  );
}
