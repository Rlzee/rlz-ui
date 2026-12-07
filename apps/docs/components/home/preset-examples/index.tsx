"use client";

import type { RegistryPreset } from "@rlz/registry";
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

export function PresetExamples({ preset }: { preset: RegistryPreset }) {
  return (
    <PresetExamplesProvider preset={preset}>
      <div data-preset-examples className={`${entrance.gallery} columns-1 gap-5 md:columns-2 xl:columns-4 [&>div]:mb-5 [&>div]:break-inside-avoid`}>
        <ContributionHistory />
        <TeamInvitation />
        <PayoutSettings />
        <NewConversation />
        <SavingsGoals />
        <Transactions />
        <Notifications />
        <Subscription />
      </div>
    </PresetExamplesProvider>
  );
}
