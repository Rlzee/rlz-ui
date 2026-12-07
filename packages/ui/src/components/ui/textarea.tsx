"use client";

import type * as React from "react";
import { Field as FieldPrimitive } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { inputVariants, type InputVariant } from "./input";

type TextareaProps = React.ComponentProps<"textarea"> & {
  variant?: InputVariant;
};

function Textarea({
  variant = "primary",
  className,
  ref,
  value,
  defaultValue,
  disabled,
  id,
  name,
  required,
  ...props
}: TextareaProps) {
  return (
    <FieldPrimitive.Control
      ref={ref}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      id={id}
      name={name}
      required={required}
      render={(controlProps: React.ComponentProps<"textarea">) => (
        <textarea
          {...mergeProps(controlProps, props)}
          data-slot="textarea"
          data-variant={variant}
          className={cn(
            inputVariants({ variant }),
            "min-h-20.5 max-sm:min-h-23.5",
            "py-2 text-base md:text-sm",
            controlProps.className,
            className
          )}
        />
      )}
    />
  );
}

export { Textarea, type TextareaProps };
