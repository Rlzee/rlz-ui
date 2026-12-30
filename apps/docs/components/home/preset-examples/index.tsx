"use client";

import type { RegistryPreset } from "@rlzee/registry";
import { ContributionHistory } from "./contribution-history";
import { NewConversation } from "./new-conversation";
import { Notifications } from "./notifications";
import { PayoutSettings } from "./payout-settings";
import { PresetExamplesProvider } from "./preset-context";
import { SavingsGoals } from "./savings-goals";
import { Subscription } from "./subscription";
import { TeamInvitation } from "./team-invitation";
import { Transactions } from "./transactions";
import entrance from "../home-entrance.module.css";
import {
  HOMEPAGE_EXAMPLES,
  type HomepageExampleId,
} from "@/lib/homepage-examples";

const examples = {
  "contribution-history": ContributionHistory,
  "team-invitation": TeamInvitation,
  "payout-settings": PayoutSettings,
  "new-conversation": NewConversation,
  "savings-goals": SavingsGoals,
  transactions: Transactions,
  notifications: Notifications,
  subscription: Subscription,
} satisfies Record<HomepageExampleId, React.ComponentType>;

export function PresetExamples({
  preset,
  example,
  layout = "homepage",
}: {
  preset: RegistryPreset;
  example?: HomepageExampleId;
  layout?: "homepage" | "creator";
}) {
  return (
    <PresetExamplesProvider preset={preset}>
      <div
        data-preset-examples
        className={
          example
            ? "mx-auto w-full max-w-md"
            : `${entrance.gallery} columns-1 gap-5 md:columns-2 ${
                layout === "creator" ? "lg:columns-3" : "xl:columns-4"
              } [&>div]:mb-5 [&>div]:break-inside-avoid`
        }
      >
        {HOMEPAGE_EXAMPLES.filter(
          (item) => !example || item.id === example
        ).map(({ id }) => {
          const Component = examples[id];
          return <Component key={id} />;
        })}
      </div>
    </PresetExamplesProvider>
  );
}
