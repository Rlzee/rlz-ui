"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";

type LabelProps = useRender.ComponentProps<"label">;

function Label({ className, render, ...props }: LabelProps) {
  const defaultProps = {
    "data-slot": "label",
    className: cn(
      "inline-flex items-center gap-2 text-sm font-medium text-foreground leading-none select-none",
      "group-data-disabled:state-disabled group-data-disabled/field:state-disabled",
      "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
      className
    ),
  };

  return useRender({
    defaultTagName: "label",
    props: mergeProps<"label">(defaultProps, props),
    render,
  });
}

export { Label, type LabelProps };
