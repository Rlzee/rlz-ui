"use client";

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group";
import { cn } from "cn";
import { Check, Minus } from "lucide-react";

function CheckboxRoot({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "relative inline-flex bg-transparent border peer size-4 shrink-0 rounded-[clamp(0px,var(--radius-sm),6px)] outline-none transition-shadow",
        "data-checked:bg-primary data-checked:text-primary-foreground data-checked:shadow-md ring-0",
        "focus-visible:state-focus-ring aria-invalid:state-invalid data-disabled:state-disabled",
        className
      )}
      {...props}
    />
  );
}

function CheckboxIndicator({
  children,
  className,
  ...props
}: CheckboxPrimitive.Indicator.Props) {
  return (
    <CheckboxPrimitive.Indicator
      data-slot="checkbox-indicator"
      className={cn(
        "group/indicator -inset-px absolute flex items-center justify-center rounded-[clamp(0px,var(--radius-sm),6px)] text-primary-foreground",
        "data-unchecked:hidden data-checked:bg-primary data-indeterminate:text-primary",
        "[&_svg:not([class*='size-'])]:size-3.5",
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          <Check className="group-data-indeterminate/indicator:hidden" />
          <Minus className="hidden group-data-indeterminate/indicator:block" />
        </>
      )}
    </CheckboxPrimitive.Indicator>
  );
}

type CheckboxProps = CheckboxPrimitive.Root.Props;

function Checkbox({ children, ...props }: CheckboxProps) {
  return (
    <CheckboxRoot {...props}>
      <CheckboxIndicator>{children}</CheckboxIndicator>
    </CheckboxRoot>
  );
}

function CheckboxGroup({ className, ...props }: CheckboxGroupPrimitive.Props) {
  return (
    <CheckboxGroupPrimitive
      data-slot="checkbox-group"
      className={cn("flex flex-col items-start gap-2", className)}
      {...props}
    />
  );
}

const CheckboxExport = Object.assign(Checkbox, {
  Root: CheckboxRoot,
  Indicator: CheckboxIndicator,
  Group: CheckboxGroup,
});

export {
  CheckboxExport as Checkbox,
  CheckboxRoot,
  CheckboxIndicator,
  CheckboxGroup,
  type CheckboxProps,
};
