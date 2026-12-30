"use client";

import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible } from "@rlzee/ui/components/ui/collapsible";
import { cn } from "@rlzee/ui/lib/cn";

type CollapsibleSectionProps = ComponentProps<typeof Collapsible> & {
  header: ReactNode;
};

export function CollapsibleSection({
  header,
  children,
  className,
  defaultOpen = true,
  ...props
}: CollapsibleSectionProps) {
  return (
    <Collapsible
      defaultOpen={defaultOpen}
      className={cn(
        "overflow-hidden rounded-lg border border-border/70 bg-background",
        className
      )}
      {...props}
    >
      <Collapsible.Trigger className="group flex w-full cursor-pointer items-center gap-2 px-3 py-3 text-left text-sm hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2">
        <ChevronDown className="size-4 shrink-0 -rotate-90 transition-transform group-data-panel-open:rotate-0" />
        {header}
      </Collapsible.Trigger>
      <Collapsible.Panel>{children}</Collapsible.Panel>
    </Collapsible>
  );
}
