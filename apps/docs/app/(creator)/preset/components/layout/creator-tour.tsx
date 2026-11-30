"use client";

import { useEffect, useState } from "react";
import { useAtom } from "jotai";
import { Button } from "@rlz/ui/components/ui/button";
import { Dialog } from "@rlz/ui/components/ui/dialog";
import { CREATOR_TOUR_KEY, CREATOR_TOUR_STEPS } from "../../lib/creator-tour";
import { creatorTourStepAtom } from "../../state/creator-tour";

/** Mounted only once the draft choice has been resolved. */
export function CreatorTour() {
  const [step, setStep] = useAtom(creatorTourStepAtom);
  const [bounds, setBounds] = useState<{ top: number; left: number; width: number; height: number }>();

  useEffect(() => {
    try {
      if (!localStorage.getItem(CREATOR_TOUR_KEY)) setStep(0);
    } catch {
      // A blocked storage API must not prevent the tutorial or editor from working.
      setStep(0);
    }
  }, [setStep]);

  const current = step === null ? undefined : CREATOR_TOUR_STEPS[step];
  useEffect(() => {
    if (!current) {
      setBounds(undefined);
      return;
    }
    const element = document.querySelector(`[data-creator-tour="${current.target}"]`);
    if (!element) {
      setBounds(undefined);
      return;
    }
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setBounds({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [current]);

  const dismiss = () => {
    try {
      localStorage.setItem(CREATOR_TOUR_KEY, "seen");
    } catch {
      // Closing still works when browser storage is unavailable.
    }
    setStep(null);
  };

  return (
    <Dialog open={current !== undefined} onOpenChange={(open) => { if (!open) dismiss(); }}>
      {current && (
        <>
          {bounds && (
            <div
              aria-hidden="true"
              data-creator-tour-highlight={current.target}
              className="pointer-events-none fixed z-[49] rounded-md outline-2 outline-offset-2 outline-primary"
              style={{
                ...bounds,
                boxShadow: "0 0 0 9999px color-mix(in oklab, var(--background) 85%, transparent)",
              }}
            />
          )}
          <Dialog.Popup
            backdrop={!bounds}
            backdropBlur={false}
            showCloseButton={false}
            className="w-[min(24rem,calc(100vw-2rem))]"
            style={bounds ? {
              position: "fixed",
              left: bounds.left + bounds.width / 2 < window.innerWidth / 2
                ? Math.max(16, window.innerWidth - 400)
                : 16,
              top: Math.max(16, Math.min(window.innerHeight - 340, bounds.top + 32)),
            } : undefined}
          >
            <Dialog.Header>
              <p className="mb-2 text-xs text-muted-foreground">Creator tour · {(step ?? 0) + 1} / {CREATOR_TOUR_STEPS.length}</p>
              <Dialog.Title>{current.title}</Dialog.Title>
              <Dialog.Description>{current.description}</Dialog.Description>
            </Dialog.Header>
            <Dialog.Body>
              <p className="text-xs text-muted-foreground">
                This tour does not change your preset. Replay it anytime from Help.
              </p>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="ghost" onClick={dismiss}>Skip tour</Button>
              <Button variant="outline" disabled={step === 0} onClick={() => setStep((step ?? 0) - 1)}>
                Previous
              </Button>
              <Button onClick={() => {
                if (step === CREATOR_TOUR_STEPS.length - 1) dismiss();
                else setStep((step ?? 0) + 1);
              }}>
                {step === CREATOR_TOUR_STEPS.length - 1 ? "Finish" : "Next"}
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </>
      )}
    </Dialog>
  );
}
