import type { BrowserContext, Page } from "playwright";
import { CREATOR_TOUR_KEY } from "../../lib/creator-tour";

/** Non-onboarding tests exercise the editor as a returning visitor. */
export async function skipCreatorTour(target: Page | BrowserContext) {
  await target.addInitScript((key) => {
    try {
      localStorage.setItem(key, "seen");
    } catch {
      // Some tests intentionally make browser storage unavailable.
    }
  }, CREATOR_TOUR_KEY);
}
