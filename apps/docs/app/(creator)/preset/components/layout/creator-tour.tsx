"use client";

import { useEffect, useState } from "react";
import { useAtom, useAtomValue } from "jotai";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@rlz/ui/components/ui/button";
import { Dialog } from "@rlz/ui/components/ui/dialog";
import { CREATOR_TOUR_KEY, CREATOR_TOUR_STEPS } from "../../lib/creator-tour";
import { creatorTourStepAtom } from "../../state/creator-tour";
import { creatorModeAtom } from "../../state/creator-mode";

// Only left/top are animated here; the shared Dialog owns its entry/exit effects.
const TourPopup = motion.create(Dialog.Content);

/** Mounted only once the draft choice has been resolved. */
export function CreatorTour() {
  const mode = useAtomValue(creatorModeAtom);
  return mode === "simple" ? null : <AdvancedCreatorTour />;
}

function AdvancedCreatorTour() {
  const [step, setStep] = useAtom(creatorTourStepAtom);
  const [lastStep, setLastStep] = useState(0);
  const [bounds, setBounds] = useState<{ top: number; left: number; width: number; height: number }>();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const reducedMotion = useReducedMotion();
  const transition = {
    type: "tween" as const,
    duration: reducedMotion ? 0 : 0.55,
    ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
  };

  useEffect(() => {
    try {
      if (!localStorage.getItem(CREATOR_TOUR_KEY)) setStep(0);
    } catch {
      // A blocked storage API must not prevent the tutorial or editor from working.
      setStep(0);
    }
  }, [setStep]);

  // Retain the content and position during the Dialog's normal closing animation.
  const current = CREATOR_TOUR_STEPS[step ?? lastStep]!;
  useEffect(() => {
    if (step !== null) setLastStep(step);
  }, [step]);

  useEffect(() => {
    const element = document.querySelector(`[data-creator-tour="${current.target}"]`);
    if (!element) {
      setBounds(undefined);
      return;
    }
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setBounds({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
      setViewport({ width: window.innerWidth, height: window.innerHeight });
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

  const cardWidth = Math.min(384, viewport.width - 32);
  const position = bounds ? {
    left: bounds.left + bounds.width + 24 + cardWidth <= viewport.width - 16
      ? bounds.left + bounds.width + 24
      : Math.max(16, bounds.left - cardWidth - 24),
    top: Math.max(16, Math.min(viewport.height - 340, bounds.top + 32)),
  } : undefined;

  return (
    <Dialog open={step !== null && !!bounds} onOpenChange={(open) => { if (!open) dismiss(); }}>
        <>
          {step !== null && bounds && (
            <motion.div
              aria-hidden="true"
              data-creator-tour-highlight={current.target}
              initial={false}
              animate={bounds}
              transition={transition}
              className="pointer-events-none fixed z-[49] rounded-md outline-2 outline-offset-2 outline-primary"
              style={{
                boxShadow: "0 0 0 9999px color-mix(in oklab, var(--background) 85%, transparent)",
              }}
            />
          )}
          <TourPopup
            backdrop={false}
            showCloseButton={false}
            className="w-[min(24rem,calc(100vw-2rem))]"
            initial={false}
            animate={position}
            transition={transition}
            style={{ position: "fixed" }}
          >
            <Dialog.Header>
              <p className="mb-2 text-xs text-muted-foreground">Creator tour · {(step ?? lastStep) + 1} / {CREATOR_TOUR_STEPS.length}</p>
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
          </TourPopup>
        </>
    </Dialog>
  );
}
