import type { BrowserContext, Page } from "playwright";
import { CREATOR_TOUR_KEYS } from "@creator/features/tour/lib/creator-tour";

/** Non-onboarding tests exercise the editor as a returning visitor. */
export async function skipCreatorTour(target: Page | BrowserContext) {
  await target.addInitScript((keys) => {
    try {
      for (const key of keys) localStorage.setItem(key, "seen");
    } catch {
      // Some tests intentionally make browser storage unavailable.
    }
  }, Object.values(CREATOR_TOUR_KEYS));
}
