"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@rlzee/ui/components/ui/badge";
import { Button } from "@rlzee/ui/components/ui/button";
import { Switch } from "@rlzee/ui/components/ui/switch";
import { cn } from "@rlzee/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function Subscription() {
  const part = usePart();
  const [annual, setAnnual] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  return (
    <ExampleCard
      title="Room to grow"
      description="For independent minds and ambitious teams."
      footer={
        <>
          <Button
            className={cn(part("button"), "w-full")}
            onClick={() => setSubscribed(true)}
            disabled={subscribed}
          >
            {subscribed ? "Demo plan selected" : "Choose Studio"}
          </Button>
          <p role="status" className="mt-3 text-xs text-muted-foreground">
            {subscribed
              ? `Studio selected: $${annual ? 144 : 18}, billed ${
                  annual ? "yearly" : "monthly"
                }. No charge was made.`
              : "Try the plan picker. No payment required."}
          </p>
        </>
      }
    >
      <Badge className={part("badge")}>Studio</Badge>
      <p className="mb-5 mt-3">
        <span className="text-4xl font-semibold tracking-tight">
          ${annual ? 12 : 18}
        </span>
        <span className="text-xs text-muted-foreground"> / member / month</span>
      </p>
      <label className="mb-5 flex cursor-pointer items-center justify-between gap-3 text-xs">
        <span>Yearly billing · save 33%</span>
        <Switch.Root
          checked={annual}
          onCheckedChange={(value) => {
            setAnnual(value);
            setSubscribed(false);
          }}
          className={part("switch")}
        >
          <Switch.Thumb className={part("switch", "Thumb")} />
        </Switch.Root>
      </label>
      <ul className="space-y-3 text-xs">
        {[
          "Unlimited projects",
          "Shared component libraries",
          "Team roles and permissions",
        ].map((feature) => (
          <li key={feature} className="flex items-center gap-2">
            <Check className="size-3.5 text-primary" aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
    </ExampleCard>
  );
}
