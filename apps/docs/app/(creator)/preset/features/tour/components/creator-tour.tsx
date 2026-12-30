"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAtom, useAtomValue, useStore } from "jotai";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@rlzee/ui/components/ui/button";
import { Dialog } from "@rlzee/ui/components/ui/dialog";
import {
  CREATOR_TOUR_KEYS,
  creatorTourSteps,
  type CreatorTourMode,
  type SimpleEditorTab,
} from "@creator/features/tour/lib/creator-tour";
import {
  creatorTourStepAtom,
  simpleEditorTabAtom,
} from "@creator/features/tour/state/creator-tour";
import { creatorModeAtom } from "@creator/workspace/state/creator-mode";

// Only left/top are animated here; the shared Dialog owns entry/exit effects.
// Animate the mounted popup, not the portal wrapper, so its first position is correct.
const TourPopup = motion.create(Dialog.Popup);

/** Mounted only once the draft choice has been resolved. */
export function CreatorTour() {
  const mode = useAtomValue(creatorModeAtom);
  return <ModeCreatorTour key={mode} mode={mode} />;
}

function ModeCreatorTour({ mode }: { mode: CreatorTourMode }) {
  const store = useStore();
  const [step, setStep] = useAtom(creatorTourStepAtom);
  const [initialized, setInitialized] = useState(false);
  const [lastStep, setLastStep] = useState(0);
  const [bounds, setBounds] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  }>();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const previousTab = useRef<SimpleEditorTab | null>(null);
  const reducedMotion = useReducedMotion();
  const steps = creatorTourSteps(mode);
  const index = Math.max(0, Math.min(step ?? lastStep, steps.length - 1));
  const current = steps[index]!;
  const anchor = current.anchor ?? current.target;
  const active = initialized && step !== null;
  const transition = useMemo(
    () => ({
      type: "tween" as const,
      duration: reducedMotion ? 0 : 0.55,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    }),
    [reducedMotion]
  );

  useEffect(() => {
    let seen = false;
    try {
      seen = !!localStorage.getItem(CREATOR_TOUR_KEYS[mode]);
    } catch {
      // Blocked storage must not prevent the tutorial or editor from working.
    }
    setStep(seen ? null : 0);
    setInitialized(true);
  }, [mode, setStep]);

  useEffect(() => {
    if (!initialized) return;
    if (step !== null) setLastStep(index);
    if (mode !== "simple") return;
    if (step !== null) {
      if (previousTab.current === null)
        previousTab.current = store.get(simpleEditorTabAtom);
      if (current.simpleTab) store.set(simpleEditorTabAtom, current.simpleTab);
    } else if (previousTab.current !== null) {
      store.set(simpleEditorTabAtom, previousTab.current);
      previousTab.current = null;
    }
  }, [initialized, step, index, mode, current, store]);

  // Restore navigation after mode switches or viewport gating, without touching design data.
  useEffect(
    () => () => {
      if (previousTab.current !== null)
        store.set(simpleEditorTabAtom, previousTab.current);
    },
    [store]
  );

  useEffect(() => {
    if (!active) return;
    let observed: Element | undefined;
    const measure = () => {
      if (!observed?.isConnected) return;
      const rect = observed.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      setBounds((previous) =>
        previous &&
        previous.top === rect.top &&
        previous.left === rect.left &&
        previous.width === rect.width &&
        previous.height === rect.height
          ? previous
          : {
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height,
            }
      );
      setViewport((previous) =>
        previous.width === window.innerWidth &&
        previous.height === window.innerHeight
          ? previous
          : { width: window.innerWidth, height: window.innerHeight }
      );
    };
    const resize = new ResizeObserver(measure);
    const attach = () => {
      const element = document.querySelector(`[data-creator-tour="${anchor}"]`);
      if (!element || element.closest("[hidden]")) return false;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      observed = element;
      resize.observe(element);
      measure();
      return true;
    };
    // Keep a shared region observed across its tabs; only re-anchor when changing zones.
    const mutations = new MutationObserver(() => {
      if (attach()) mutations.disconnect();
    });
    const frame = requestAnimationFrame(() => {
      if (!attach())
        mutations.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["hidden"],
        });
    });
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [active, anchor]);

  const dismiss = () => {
    try {
      localStorage.setItem(CREATOR_TOUR_KEYS[mode], "seen");
    } catch {
      // Closing still works when browser storage is unavailable.
    }
    setStep(null);
  };

  const cardWidth = Math.min(384, Math.max(0, viewport.width - 32));
  const position = useMemo(
    () =>
      bounds
        ? {
            left:
              bounds.left + bounds.width + 24 + cardWidth <= viewport.width - 16
                ? bounds.left + bounds.width + 24
                : Math.max(16, bounds.left - cardWidth - 24),
            top: Math.max(16, Math.min(viewport.height - 340, bounds.top + 32)),
          }
        : undefined,
    [bounds, viewport]
  );

  return (
    <Dialog
      open={active && !!bounds}
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
    >
      {active && bounds && (
        <motion.div
          aria-hidden="true"
          data-creator-tour-highlight={current.target}
          initial={false}
          animate={bounds}
          transition={transition}
          className="pointer-events-none fixed z-[49] rounded-md outline-2 outline-offset-2 outline-primary"
          style={{
            boxShadow:
              "0 0 0 9999px color-mix(in oklab, var(--background) 85%, transparent)",
          }}
        />
      )}
      <Dialog.Portal>
        <Dialog.Viewport>
          <TourPopup
            className="w-[min(24rem,calc(100vw-2rem))]"
            initial={false}
            animate={position}
            transition={transition}
            style={{ position: "fixed" }}
          >
            <Dialog.Header>
              <p className="mb-2 text-xs text-muted-foreground">
                {mode === "simple" ? "Simple" : "Advanced"} Creator tour ·{" "}
                {index + 1} / {steps.length}
              </p>
              <Dialog.Title>{current.title}</Dialog.Title>
              <Dialog.Description>{current.description}</Dialog.Description>
            </Dialog.Header>
            <Dialog.Body>
              <p className="text-xs text-muted-foreground">
                This tour does not change your preset. Replay it anytime from
                Help.
              </p>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="ghost" onClick={dismiss}>
                Skip tour
              </Button>
              <Button
                variant="outline"
                disabled={index === 0}
                onClick={() => setStep(index - 1)}
              >
                Previous
              </Button>
              <Button
                onClick={() => {
                  if (index === steps.length - 1) dismiss();
                  else setStep(index + 1);
                }}
              >
                {index === steps.length - 1 ? "Finish" : "Next"}
              </Button>
            </Dialog.Footer>
          </TourPopup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog>
  );
}
