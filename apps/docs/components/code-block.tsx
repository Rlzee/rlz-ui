"use client";

import type * as React from "react";
import { CopyButton } from "@/components/copy-button";
import { Card } from "@rlzee/ui/components/ui/card";
import { cn } from "@rlzee/ui/lib/cn";

export function CodeBlock({
  children,
  className,
  rawCode,
}: {
  children: React.ReactNode;
  className?: string;
  rawCode?: string;
}) {
  return (
    <Card
      data-docs-code-block=""
      className={cn(
        "p-0 relative min-w-0 rounded-md gap-0 border dark:border dark:ring-0",
        className
      )}
    >
      <CopyButton className="absolute right-2 top-2 z-2" code={rawCode ?? ""} />
      {children}
    </Card>
  );
}
