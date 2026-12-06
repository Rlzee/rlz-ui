"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { cn } from "cn";

function RadioRoot({ className, ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root
      data-slot="radio"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full bg-transparent",
        "data-checked:bg-foreground data-unchecked:border",
        "focus-visible:state-focus-ring aria-invalid:state-invalid",
        "data-disabled:state-disabled",
        className
      )}
      {...props}
    />
  );
}

function RadioIndicator({
  className,
  ...props
}: RadioPrimitive.Indicator.Props) {
  return (
    <RadioPrimitive.Indicator
      data-slot="radio-indicator"
      className={cn(
        "flex before:size-2 before:rounded-full before:bg-background data-unchecked:hidden",
        className
      )}
      {...props}
    />
  );
}

type RadioProps = RadioPrimitive.Root.Props & {
  indicatorProps?: RadioPrimitive.Indicator.Props;
};

function Radio({ indicatorProps, ...props }: RadioProps) {
  return (
    <RadioRoot {...props}>
      <RadioIndicator {...indicatorProps} />
    </RadioRoot>
  );
}

function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("grid gap-3", className)}
      {...props}
    />
  );
}

const RadioExports = Object.assign(Radio, {
  Root: RadioRoot,
  Indicator: RadioIndicator,
  Group: RadioGroup,
});

export {
  RadioExports as Radio,
  RadioRoot,
  RadioIndicator,
  RadioGroup,
  type RadioProps,
};
