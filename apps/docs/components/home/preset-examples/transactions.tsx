"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { cn } from "@rlzee/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function Transactions() {
  const part = usePart();
  const [all, setAll] = useState(false);
  const items = [
    {
      name: "Studio subscription",
      category: "Software",
      amount: "−$18.00",
      incoming: false,
    },
    {
      name: "Client payment",
      category: "Design services",
      amount: "+$2,400.00",
      incoming: true,
    },
    {
      name: "Sunday Coffee",
      category: "Food & drink",
      amount: "−$6.50",
      incoming: false,
    },
    {
      name: "Font licensing",
      category: "Design assets",
      amount: "−$48.00",
      incoming: false,
    },
    {
      name: "Project deposit",
      category: "Design services",
      amount: "+$800.00",
      incoming: true,
    },
  ];
  return (
    <ExampleCard
      title="Recent transactions"
      description="The everyday rhythm of your business."
      footer={
        <Button
          variant="outline"
          className={cn(
            part("button", "Root", { variant: "outline" }),
            "w-full"
          )}
          onClick={() => setAll(!all)}
        >
          {all ? "Show fewer transactions" : "View all transactions"}
        </Button>
      }
    >
      <ul className="divide-y">
        {items.slice(0, all ? items.length : 3).map((item) => (
          <li
            key={item.name}
            className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)] bg-accent">
              {item.incoming ? (
                <ArrowDownLeft
                  className="size-4 text-muted"
                  aria-hidden="true"
                />
              ) : (
                <ArrowUpRight
                  className="size-4 text-muted"
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="min-w-0 flex-1 py-1">
              <p className="text-xs font-medium">{item.name}</p>
              <p className="leading-none mt-0.5 text-[11px] text-muted-foreground">
                {item.category}
              </p>
            </div>
            <span className="text-xs font-medium tabular-nums">
              {item.amount}
            </span>
          </li>
        ))}
      </ul>
    </ExampleCard>
  );
}
