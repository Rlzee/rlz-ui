"use client";

import * as React from "react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Collapsible } from "@rlzee/ui/components/ui/collapsible";
import { Separator } from "@rlzee/ui/components/ui/separator";
import { cn } from "@rlzee/ui/lib/cn";

export function CodeCollapsibleWrapper({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Collapsible>) {
  const [isOpened, setIsOpened] = React.useState(false);

  return (
    <Collapsible
      className={cn(
        "group/collapsible relative overflow-hidden rounded-md border",
        className
      )}
      onOpenChange={setIsOpened}
      open={isOpened}
      {...props}
    >
      <div className="absolute top-2 right-10 z-10 flex items-center">
        <Collapsible.Trigger
          render={
            <Button className="text-muted-foreground" variant="ghost" size="sm">
              {isOpened ? "Collapse" : "Expand"}
            </Button>
          }
        />
        <Separator className="mx-2 h-4" orientation="vertical" />
      </div>
      <Collapsible.Panel
        className="relative h-full overflow-hidden data-closed:max-h-64 [&>figure]:mt-0"
        hidden={false}
        keepMounted
      >
        {children}
      </Collapsible.Panel>
      <Collapsible.Trigger className="bg-linear-to-b from-transparent via-card/90 to-card absolute inset-x-0 bottom-0 flex h-20 cursor-pointer items-center justify-center font-medium text-muted-foreground text-sm transition-colors hover:text-foreground group-data-open/collapsible:hidden">
        {isOpened ? "Collapse" : "Expand"}
      </Collapsible.Trigger>
    </Collapsible>
  );
}
