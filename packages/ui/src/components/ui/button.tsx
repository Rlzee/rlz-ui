"use client";

import type * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

import { LoaderCircle } from "lucide-react";

const defaultClass = cn(
  "px-3 inline-flex items-center justify-center gap-1.5 whitespace-nowrap outline-none rounded-md font-medium transition-[color,box-shadow]",
  "disabled:state-disabled",
  "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
  "focus-visible:state-focus-ring aria-invalid:state-invalid"
);

const buttonVariants = cva(defaultClass, {
  defaultVariants: {
    variant: "primary",
    size: "md",
  },
  variants: {
    variant: {
      primary: "bg-primary text-primary-foreground hover:bg-primary/80",
      outline: "bg-secondary border hover:bg-accent/70",
      secondary: "bg-accent text-secondary-foreground hover:bg-accent/70",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      link: "text-muted-foreground hover:text-foreground underline-offset-4 hover:underline",
      destructive:
        "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
    },
    size: {
      xs: "h-7 px-2 has-[>svg]:px-1.5 text-xs",
      sm: "h-8 has-[>svg]:px-2.5 text-sm",
      md: "h-9 has-[>svg]:px-3 text-sm",
      lg: "h-10 px-4 has-[>svg]:px-4 text-base",
      xl: "h-11 px-4 has-[>svg]:px-6 text-lg",
      "icon-xs": "size-7 p-0 [&>svg:not([class*='size-'])]:size-3.5",
      "icon-sm": "size-8 p-0 [&>svg:not([class*='size-'])]:size-4",
      "icon-md": "size-9 p-0 [&>svg:not([class*='size-'])]:size-4",
      "icon-lg": "size-10 p-0 [&>svg:not([class*='size-'])]:size-5",
      "icon-xl": "size-11 p-0 [&>svg:not([class*='size-'])]:size-6",
    },
  },
});

type ButtonProps = useRender.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { loading?: boolean };

function Button({
  className,
  variant,
  size,
  render,
  children,
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  const isDisabled: boolean = Boolean(loading || disabled);

  const typeValue: React.ButtonHTMLAttributes<HTMLButtonElement>["type"] =
    render ? undefined : "button";

  const defaultProps = {
    "data-slot": "button",
    "aria-disabled": loading || undefined,
    "aria-busy": loading || undefined,
    "data-loading": loading ? "" : undefined,
    type: typeValue,
    disabled: isDisabled,
    className: cn(buttonVariants({ className, size, variant })),
    children: (
      <>
        {children}
        {loading && (
          <LoaderCircle
            data-slot="button-loading-indicator"
            aria-label="Loading"
            className="animate-spin"
            role="status"
          />
        )}
      </>
    ),
  };

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  });
}

export {
  Button,
  buttonVariants,
  type ButtonProps,
  defaultClass as buttonDefaultClass,
};
