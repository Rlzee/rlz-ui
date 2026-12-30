"use client";

import { useState } from "react";
import { Check, CreditCard } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Slider } from "@rlzee/ui/components/ui/slider";
import { Textarea } from "@rlzee/ui/components/ui/textarea";
import { cn } from "@rlzee/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function PayoutSettings() {
  const part = usePart();
  const [amount, setAmount] = useState(250);
  const [saved, setSaved] = useState(false);
  return (
    <ExampleCard
      title="Payout settings"
      description="Choose when your earnings come home."
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}
      >
        <div>
          <p className="mb-2 text-xs font-medium">Payout account</p>
          <div className="flex items-center gap-3 rounded-[var(--radius)] p-3 bg-accent">
            <CreditCard
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="text-xs">
              <p className="font-medium">Checking •••• 4829</p>
              <p className="mt-1 text-muted-foreground">USD · Bank transfer</p>
            </div>
          </div>
        </div>
        <div>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="demo-payout-threshold"
              className="text-xs font-medium"
            >
              Minimum payout
            </label>
            <span className="text-xl font-semibold tabular-nums">
              ${amount.toLocaleString("en-US")}
            </span>
          </div>
          <Slider
            id="demo-payout-threshold"
            value={amount}
            onValueChange={(value) => {
              setAmount(Array.isArray(value) ? value[0]! : value);
              setSaved(false);
            }}
            min={50}
            max={1000}
            step={25}
            className={part("slider")}
            thumbProps={{
              "aria-label": "Minimum payout",
              className: part("slider", "Thumb"),
            }}
            trackProps={{ className: part("slider", "Track") }}
            indicatorProps={{ className: part("slider", "Indicator") }}
          />
          <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
            <span>$50 min</span>
            <span>$1,000 max</span>
          </div>
        </div>
        <div>
          <label
            htmlFor="demo-payout-notes"
            className="mb-2 block text-xs font-medium"
          >
            Notes
          </label>
          <Textarea
            id="demo-payout-notes"
            placeholder="Add a note for your records…"
            maxLength={300}
            onChange={() => setSaved(false)}
            className={cn(part("textarea"), "w-full resize-y")}
          />
        </div>
        <Button type="submit" className={cn(part("button"), "w-full")}>
          {saved ? (
            <>
              <Check aria-hidden="true" /> Settings saved
            </>
          ) : (
            "Save payout settings"
          )}
        </Button>
        <p role="status" className="text-xs text-muted-foreground">
          {saved
            ? `Demo threshold saved at $${amount.toLocaleString("en-US")}.`
            : "Demo only. No bank account is connected."}
        </p>
      </form>
    </ExampleCard>
  );
}
