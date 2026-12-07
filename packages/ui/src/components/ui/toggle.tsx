"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { createContext, useContext } from "react";
import { Group, GroupSeparator } from "./group";

const toggleVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-md",
    "bg-transparent text-sm font-medium text-muted-foreground whitespace-nowrap",
    "hover:bg-accent/70 hover:text-foreground",
    "data-pressed:bg-accent data-pressed:text-foreground",
    "data-disabled:state-disabled",
    "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
    "transition-[color,background-color,box-shadow] motion-reduce:transition-none",
    "outline-none aria-invalid:state-invalid focus-visible:state-focus-ring",
  ],
  {
    variants: {
      variant: {
        default: "px-3",
        outline: "border border-border bg-secondary px-3",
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
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
);

type ToggleVariants = VariantProps<typeof toggleVariants>;

type ToggleProps = TogglePrimitive.Props & ToggleVariants;

type ToggleGroupProps = ToggleGroupPrimitive.Props &
  ToggleVariants & {
    attached?: boolean;
  };

const ToggleGroupContext = createContext<ToggleVariants>({});

function ToggleRoot({ className, variant, size, ...props }: ToggleProps) {
  const ctx = useContext(ToggleGroupContext);

  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(
        toggleVariants({
          variant: variant ?? ctx.variant ?? "default",
          size: size ?? ctx.size ?? "md",
        }),
        className
      )}
      {...props}
    />
  );
}

function ToggleGroup({
  variant = "default",
  size = "md",
  orientation = "horizontal",
  attached = variant === "outline",
  className,
  ...props
}: ToggleGroupProps) {
  return (
    <ToggleGroupContext.Provider value={{ variant, size }}>
      <ToggleGroupPrimitive
        orientation={orientation}
        render={(renderProps) => (
          <Group
            {...renderProps}
            data-slot="group"
            data-toggle-group=""
            orientation={orientation}
            attached={attached}
            className={cn(renderProps.className, className)}
          />
        )}
        {...props}
      />
    </ToggleGroupContext.Provider>
  );
}

const ToggleExports = Object.assign(ToggleRoot, {
  Group: ToggleGroup,
  GroupSeparator,
});

export {
  ToggleExports as Toggle,
  ToggleRoot,
  ToggleGroup,
  GroupSeparator as ToggleGroupSeparator,
  toggleVariants,
  type ToggleVariants,
  type ToggleProps,
  type ToggleGroupProps,
};
