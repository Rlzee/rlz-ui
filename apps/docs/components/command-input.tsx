"use client";

import * as React from "react";

import { useIsMac } from "@/hooks/use-is-mac";

import { CommandDialogTrigger } from "@rlzee/ui/components/ui/command";
import { commandHandle } from "./command-menu";

import { Button } from "@rlzee/ui/components/ui/button";
import { Kbd } from "@rlzee/ui/components/ui/kbd";
import { cn } from "@rlzee/ui/lib/cn";

export function CommandInput({ className }: { className?: string }) {
  const isMac = useIsMac();

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        if (
          (e.target instanceof HTMLElement && e.target.isContentEditable) ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        ) {
          return;
        }

        e.preventDefault();
        commandHandle.open(null);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  return (
    <CommandDialogTrigger
      handle={commandHandle}
      render={
        <Button
          data-slot="button-search"
          size="sm"
          className={cn("bg-accent/60 border hover:bg-accent", className)}
          aria-label="Open search"
        />
      }
    >
      <span className="text-muted-foreground pr-1.5">Search...</span>
      <Kbd className="dark:bg-muted/7 bg-secondary dark:border-0">
        {isMac ? "⌘ K" : "Ctrl K"}
      </Kbd>
    </CommandDialogTrigger>
  );
}
