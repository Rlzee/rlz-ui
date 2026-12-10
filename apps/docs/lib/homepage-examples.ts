/** Shared labels for the homepage gallery and the Creator's preview selector. */
export const HOMEPAGE_EXAMPLES = [
  { id: "contribution-history", label: "Contribution history" },
  { id: "team-invitation", label: "Team invitation" },
  { id: "payout-settings", label: "Payout settings" },
  { id: "new-conversation", label: "New conversation" },
  { id: "savings-goals", label: "Savings goals" },
  { id: "transactions", label: "Transactions" },
  { id: "notifications", label: "Notifications" },
  { id: "subscription", label: "Subscription" },
] as const;

export type HomepageExampleId = (typeof HOMEPAGE_EXAMPLES)[number]["id"];
