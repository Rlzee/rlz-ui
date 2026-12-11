"use client";

import * as React from "react";
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";
import { cn } from "cn";

function FieldsetRoot({ className, ...props }: FieldsetPrimitive.Root.Props) {
  return (
    <FieldsetPrimitive.Root
      data-slot="fieldset"
      className={cn("flex min-w-0 flex-col gap-6", className)}
      {...props}
    />
  );
}

function FieldsetLegend({
  className,
  ...props
}: FieldsetPrimitive.Legend.Props) {
  return (
    <FieldsetPrimitive.Legend
      data-slot="fieldset-legend"
      className={cn(
        "font-heading text-lg text-foreground leading-none font-semibold",
        className
      )}
      {...props}
    />
  );
}

function FieldsetDescription({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="fieldset-description"
      className={cn(
        "ui-description",
        "[[data-slot=fieldset-legend]+&]:-mt-5.5",
        className
      )}
      {...props}
    />
  );
}

const FieldsetExports = Object.assign(FieldsetRoot, {
  Legend: FieldsetLegend,
  Description: FieldsetDescription,
});

export { FieldsetExports as Fieldset, FieldsetLegend, FieldsetDescription };
