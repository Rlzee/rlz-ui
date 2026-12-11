import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import {
  CREATOR_TOUR_KEY,
  CREATOR_TOUR_KEYS,
  creatorTourSteps,
} from "@creator/features/tour/lib/creator-tour";
import {
  simpleEditorTabAtom,
  creatorTourStepAtom,
} from "@creator/features/tour/state/creator-tour";
import { creatorDraftContentAtom } from "@creator/features/draft/state/creator-draft";

test("each editor has its own tour and independent completion key", () => {
  assert.equal(
    CREATOR_TOUR_KEYS.advanced,
    CREATOR_TOUR_KEY,
    "Returning advanced users keep their existing completion state"
  );
  assert.notEqual(CREATOR_TOUR_KEYS.simple, CREATOR_TOUR_KEYS.advanced);
  assert.deepEqual(
    creatorTourSteps("simple")
      .filter((step) => step.simpleTab)
      .map((step) => step.anchor),
    Array(4).fill("simple-properties")
  );
  for (const mode of ["simple", "advanced"] as const) {
    const steps = creatorTourSteps(mode);
    assert.ok(steps.length > 0);
    assert.equal(new Set(steps.map((step) => step.target)).size, steps.length);
    for (const step of steps) {
      assert.ok(step.title && step.description);
      if (step.simpleTab) assert.equal(step.target, `simple-${step.simpleTab}`);
      if (mode === "simple") assert.notEqual(step.target, "explorer");
      else assert.equal(step.simpleTab, undefined);
    }
  }
});

test("tour and simple-tab navigation do not change the preset, draft or history content", () => {
  const store = createStore();
  const before = store.get(creatorDraftContentAtom);
  for (const step of creatorTourSteps("simple")) {
    if (step.simpleTab) store.set(simpleEditorTabAtom, step.simpleTab);
    store.set(creatorTourStepAtom, 2);
  }
  store.set(creatorTourStepAtom, null);
  assert.equal(store.get(creatorDraftContentAtom), before);
});
