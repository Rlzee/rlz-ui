"use client";

import type { ComponentProps } from "react";
import { Tabs } from "@rlzee/ui/components/ui/tabs";
import { WorkspaceScrollArea } from "./workspace-scroll-area";

/**
 * New workspace tabs get the shared ScrollArea by default.
 * Embedded canvases and split-pane editors explicitly manage their own scroll.
 */
export function WorkspacePanel({
  children,
  className = "",
  scroll = "auto",
  ...props
}: ComponentProps<typeof Tabs.Panel> & { scroll?: "auto" | "managed" }) {
  return (
    <Tabs.Panel
      {...props}
      className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${className}`}
    >
      {scroll === "managed" ? (
        children
      ) : (
        <WorkspaceScrollArea>
          {children}
        </WorkspaceScrollArea>
      )}
    </Tabs.Panel>
  );
}

/** Remains visible while the shared viewport scrolls underneath it. */
export function WorkspacePanelHeader({
  className = "",
  ...props
}: ComponentProps<"header">) {
  return (
    <header
      {...props}
      className={`sticky top-0 z-10 shrink-0 border-b bg-background ${className}`}
    />
  );
}
