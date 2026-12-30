"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Progress } from "@rlzee/ui/components/ui/progress";
import { cn } from "@rlzee/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function SavingsGoals() {
  const part = usePart();
  const [contribution, setContribution] = useState(0);
  return (
    <ExampleCard
      title="A little closer"
      description="Big plans start with small steps."
      footer={
        <Button
          variant="outline"
          className={cn(
            part("button", "Root", { variant: "outline" }),
            "w-full"
          )}
          disabled={contribution >= 1500}
          onClick={() =>
            setContribution((value) => Math.min(value + 250, 1500))
          }
        >
          <Plus aria-hidden="true" /> Add $250 to travel fund
        </Button>
      }
    >
      <div className="space-y-5">
        {[
          { name: "Travel fund", goal: 5000, saved: 3500 + contribution },
          { name: "New studio", goal: 12000, saved: 3840 },
        ].map((goal) => (
          <div
            key={goal.name}
            className="rounded-[var(--radius)] bg-accent p-4"
          >
            <p className="text-xs text-muted-foreground">{goal.name}</p>
            <p className="my-2 text-2xl font-semibold tabular-nums">
              ${goal.goal.toLocaleString("en-US")}
            </p>
            <Progress.Root
              value={goal.saved}
              max={goal.goal}
              aria-label={`${goal.name} savings`}
              className={part("progress")}
            >
              <Progress.Track className={part("progress", "Track")}>
                <Progress.Indicator className={part("progress", "Indicator")} />
              </Progress.Track>
            </Progress.Root>
            <div className="mt-3 flex justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                {Math.round((goal.saved / goal.goal) * 100)}% funded
              </span>
              <span>${goal.saved.toLocaleString("en-US")}</span>
            </div>
          </div>
        ))}
      </div>
    </ExampleCard>
  );
}
