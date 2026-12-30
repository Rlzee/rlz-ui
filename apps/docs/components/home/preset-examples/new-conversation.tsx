"use client";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Empty } from "@rlzee/ui/components/ui/empty";
import { Textarea } from "@rlzee/ui/components/ui/textarea";
import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { cn } from "@rlzee/ui/lib/cn";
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
          <Empty className="gap-0 p-0 py-6 md:p-0 md:py-6">
            <Empty.Header>
              <Empty.Media>
                <Sparkles
                  className="size-7 text-foreground"
                  aria-hidden="true"
                />
              </Empty.Media>
              <Empty.Title className="text-sm font-medium">
                What are we making today?
              </Empty.Title>
              <Empty.Description className="text-xs leading-relaxed">
                Draft a brief, untangle an idea,
                <br />
                or start with a simple hello.
              </Empty.Description>
            </Empty.Header>
          </Empty>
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
        className="-mx-3 pt-4"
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
