"use client";

import type * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const inputVariants = cva(
  [
    "w-full min-w-0 rounded-md border text-sm not-dark:bg-clip-padding transition-shadow",
    "outline-none placeholder:text-muted-foreground disabled:state-disabled",
    "[:where(&:not([data-variant=ghost]))]:px-3 [:where(&:not([data-variant=ghost]))]:shadow-xs",
    "[:where(&:not([data-variant=ghost]))]:focus-visible:state-focus-ring",
    "[:where(&:not([data-variant=ghost]))]:focus-visible:aria-invalid:state-invalid",
  ],
  {
    variants: {
      variant: {
        primary: "bg-input",
        secondary: "bg-accent/60",
        ghost: "border-0 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  }
);

type InputVariant = NonNullable<VariantProps<typeof inputVariants>["variant"]>;

type InputProps = Omit<
  InputPrimitive.Props & React.RefAttributes<HTMLInputElement>,
  "size"
> & {
  variant?: InputVariant;
};

function Input({ variant = "primary", className, ...props }: InputProps) {
  return (
    <InputPrimitive
      data-slot="input"
      data-variant={variant}
      className={cn(
        inputVariants({ variant }),
        "inline-flex h-9 items-center",

        // Search
        "[&::-ms-clear]:hidden [&::-ms-reveal]:hidden",
        "[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",

        // File
        "[&[type=file]]:text-muted-foreground [&[type=file]]:leading-9",
        "file:me-3 file:bg-transparent file:font-medium file:text-foreground",

        className
      )}
      {...props}
    />
  );
}

export { Input, inputVariants, type InputProps, type InputVariant };
