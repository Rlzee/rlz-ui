"use client";

import { useState } from "react";
import { Checkbox } from "@rlz/ui/components/ui/checkbox";
import { Switch } from "@rlz/ui/components/ui/switch";
import { cn } from "@rlz/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function Notifications() {
  const part = usePart();
  const [email, setEmail] = useState(true);
  const [settings, setSettings] = useState([true, true, false]);
  return (
    <ExampleCard title="Your notifications" description="Less noise. Just what matters.">
      <div className="space-y-5">
        <label className="flex cursor-pointer items-center justify-between gap-4 border-b pb-5">
          <span><span className="block text-sm font-medium">Email updates</span><span className="mt-1 block text-xs text-muted-foreground">A digest, delivered your way.</span></span>
          <Switch.Root checked={email} onCheckedChange={setEmail} className={part("switch")}><Switch.Thumb className={part("switch", "Thumb")} /></Switch.Root>
        </label>
        {[
          ["Payment activity", "Deposits, payouts and transfers."],
          ["Security alerts", "New logins and account changes."],
          ["Goal milestones", "Celebrate the progress you make."],
        ].map(([label, description], index) => (
          <label key={label} className="flex cursor-pointer items-start gap-3">
            <Checkbox.Root checked={settings[index]} onCheckedChange={(checked) => setSettings((previous) => previous.map((value, i) => i === index ? checked : value))} className={cn(part("checkbox"), "mt-0.5")}>
              <Checkbox.Indicator className={part("checkbox", "Indicator")}><Checkbox.Icon className={part("checkbox", "Icon")} /></Checkbox.Indicator>
            </Checkbox.Root>
            <span><span className="block text-sm font-medium">{label}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span></span>
          </label>
        ))}
      </div>
    </ExampleCard>
  );
}
