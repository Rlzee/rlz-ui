"use client";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@rlz/ui/components/ui/button";
import { Textarea } from "@rlz/ui/components/ui/textarea";
import { InputGroup } from "@rlz/ui/components/ui/input-group";
import { cn } from "@rlz/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function NewConversation() {
  const part = usePart();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  return (
    <ExampleCard
      title="New Chat"
      description="How can I help you today?"
      headerClassName="border-b pb-2 border-border/50 px-3"
    >
      <div className="flex min-h-44 flex-col justify-center justify">
        {messages.length === 0 ? (
          <div className="py-6 text-center">
            <Sparkles
              className="mx-auto mb-4 size-7 text-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">What are we making today?</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Draft a brief, untangle an idea,
              <br />
              or start with a simple hello.
            </p>
          </div>
        ) : (
          <ol
            aria-label="Demo conversation"
            className="mb-5 max-h-56 space-y-3 overflow-y-auto"
          >
            {messages.map((message, index) => (
              <li
                key={index}
                className="ml-5 break-words rounded-[var(--radius)] bg-accent p-3 text-xs leading-relaxed"
              >
                {message}
              </li>
            ))}
          </ol>
        )}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) {
            setMessages((previous) => [...previous, draft.trim()]);
            setDraft("");
          }
        }}
        className="-mx-3"
      >
        <InputGroup variant="secondary">
          <Textarea
            aria-label="Chat message"
            placeholder="Write a message…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={500}
            required
            className={cn(
              part("input"),
              "min-w-0 min-h-5 max-sm:min-h-5 flex-1"
            )}
          />
          <InputGroup.Addon align="block-end">
            <InputGroup.Text className="text-xs">280/0</InputGroup.Text>
            <Button
              type="submit"
              size="icon-xs"
              aria-label="Send message"
              className={cn(part("button"), "ml-auto")}
            >
              <Send aria-hidden="true" />
            </Button>
          </InputGroup.Addon>
        </InputGroup>
      </form>
    </ExampleCard>
  );
}
