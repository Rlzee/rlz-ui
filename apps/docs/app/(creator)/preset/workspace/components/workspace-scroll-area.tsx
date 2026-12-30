"use client";

import type { ComponentProps } from "react";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";

/** Shared scrolling for workspace tabs and the isolated live preview document. */
export function WorkspaceScrollArea({
  className = "",
  ...props
}: ComponentProps<typeof ScrollArea>) {
  return (
    <ScrollArea
      orientation="both"
      {...props}
      className={`min-h-0 min-w-0 flex-1 overflow-hidden ${className}`}
      data-workspace-scroll
    />
  );
}
