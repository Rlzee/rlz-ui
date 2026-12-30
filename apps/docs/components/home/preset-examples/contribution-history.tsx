"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { cn } from "@rlzee/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function ContributionHistory() {
  const part = usePart();
  const [period, setPeriod] = useState<"month" | "week">("month");
  const values = period === "month" ? [42, 68, 55, 83, 39, 92] : [30, 58, 76, 48, 90, 65];
  const labels = period === "month" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun"] : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <ExampleCard title="Contribution history" description={period === "month" ? "A little progress, every month." : "Your contributions this week."}
      footer={<Button variant="outline" className={cn(part("button", "Root", { variant: "outline" }), "w-full")} onClick={() => setPeriod(period === "month" ? "week" : "month")}>
        {period === "month" ? "View this week" : "View monthly history"} <ArrowUpRight aria-hidden="true" />
      </Button>}>
      <div role="img" aria-label={`${period === "month" ? "Monthly" : "Weekly"} contributions: ${values.join(", ")} dollars`} className="flex h-40 items-end gap-3">
        {values.map((value, index) => (
          <div key={labels[index]} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2 text-center">
            <div className="rounded-t-[var(--radius)] bg-primary" style={{ height: `${value}%`, opacity: 0.35 + index * 0.12 }} />
            <span className="text-[10px] text-muted-foreground">{labels[index]}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-[var(--radius)] bg-accent p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Next deposit</p>
          <p className="mt-1 text-sm font-medium">July 01</p>
          <p className="mt-1 text-xs text-muted-foreground">$250 scheduled</p>
        </div>
        <div className="rounded-[var(--radius)] bg-accent p-3">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Savings plan</p>
          <p className="mt-1 text-sm font-medium">Steady growth</p>
          <p className="mt-1 text-xs text-muted-foreground">Recurring monthly</p>
        </div>
      </div>
    </ExampleCard>
  );
}
