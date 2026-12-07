"use client";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@rlz/ui/components/ui/button";
import { Input } from "@rlz/ui/components/ui/input";
import { cn } from "@rlz/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function NewConversation() {
  const part = usePart();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  return (
    <ExampleCard title="A fresh conversation" description="A little space for your next big idea.">
      <div className="flex min-h-44 flex-col justify-center">
        {messages.length === 0 ? <div className="py-6 text-center">
          <Sparkles className="mx-auto mb-4 size-7 text-primary" aria-hidden="true" />
          <p className="text-sm font-medium">What are we making today?</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Draft a brief, untangle an idea,<br />or start with a simple hello.</p>
        </div> : <ol aria-label="Demo conversation" className="mb-5 max-h-56 space-y-3 overflow-y-auto">
          {messages.map((message, index) => <li key={index} className="ml-5 break-words rounded-[var(--radius)] bg-accent p-3 text-xs leading-relaxed">{message}</li>)}
        </ol>}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); if (draft.trim()) { setMessages((previous) => [...previous, draft.trim()]); setDraft(""); } }} className="flex gap-2">
        <Input aria-label="Chat message" placeholder="Write a message…" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} required className={cn(part("input"), "min-w-0 flex-1")} />
        <Button type="submit" size="icon-md" aria-label="Send message" className={part("button")}><Send aria-hidden="true" /></Button>
      </form>
      <p className="mt-3 text-[11px] text-muted-foreground">Local demo. No AI or messaging service connected.</p>
    </ExampleCard>
  );
}
