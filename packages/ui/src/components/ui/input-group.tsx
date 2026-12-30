"use client";

import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { inputVariants, type InputVariant } from "@rlzee/ui/components/ui/input";

const INTERACTIVE_SELECTOR = [
  "button",
  "a",
  "input",
  "select",
  "textarea",
  "[role='button']",
  "[role='combobox']",
  "[role='listbox']",
  "[data-slot='select-trigger']",
].join(", ");

const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text select-none items-center justify-center gap-2 text-muted-foreground leading-none font-medium [&>svg:not([class*='size-'])]:size-4 [&_svg]:-mx-0.5",
  {
    variants: {
      align: {
        "inline-start":
          "order-first has-[>button]:ml-[-0.50rem] has-[>kbd]:ml-[-0.35rem]",
        "inline-end":
          "order-last has-[>button]:mr-[-0.50rem] has-[>kbd]:mr-[-0.35rem]",
        "block-start":
          "order-first w-full justify-start pt-2 [.border-b]:pb-3 group-has-[>input]/input-group:pt-2.5",
        "block-end":
          "order-last w-full justify-start pb-2 [.border-t]:pt-3 group-has-[>input]/input-group:pb-2.5",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
);

type InputGroupProps = React.ComponentProps<"div"> & {
  variant?: InputVariant;
  focusVisible?: boolean;
};

function InputGroupRoot({
  variant = "primary",
  focusVisible = true,
  className,
  ...props
}: InputGroupProps) {
  const isGhost = variant === "ghost";

  return (
    <div
      role="group"
      data-slot="input-group"
      data-variant={variant}
      data-focus-visible={focusVisible}
      className={cn(
        inputVariants({ variant }),

        "group/input-group inline-flex h-9 min-w-0 items-center text-base transition-[color,box-shadow] md:text-sm",

        // States
        "has-[:is(input,textarea):not([type=hidden]):disabled]:state-disabled",
        !isGhost && [
          focusVisible && "has-focus-visible:state-focus-ring",
          "has-aria-invalid:state-invalid",
        ],

        // Own the appearance of controls, including those rendered through wrappers.
        "[&_input]:h-full",
        "[&_:is(input,textarea)]:border-0",
        "[&_:is(input,textarea)]:bg-transparent!",
        "[&_:is(input,textarea)]:data-popup-open:bg-transparent",
        "[&_:is(input,textarea)]:rounded-none",
        "[&_:is(input,textarea)]:shadow-none",
        "[&_:is(input,textarea)]:inset-shadow-none!",
        "[&_:is(input,textarea)]:px-0",
        "[&_:is(input,textarea)]:focus-visible:ring-0",
        "[&_:is(input,textarea)]:focus-visible:ring-offset-0",
        "[&_:is(input,textarea)]:disabled:opacity-100",
        "[&_:is(input,textarea)]:mb-0",

        // Detect wrappers structurally, without component-specific attributes.
        "[&>:has(input,textarea)]:min-w-0 [&>:has(input,textarea)]:flex-1",
        "[&_:has(input)]:h-full",
        "[&_:has(>input)]:flex [&_:has(>input)]:items-center",
        "[&_:has(input,textarea)]:mb-0",
        "[&_:has(:is(input,textarea):disabled)]:opacity-100",
        "[&_:has(>input):has(button)>input]:pe-10",

        // Textarea
        "has-[textarea]:h-auto",
        "[&_textarea]:resize-none",

        // Block
        "has-[>[data-align^=block]]:h-auto has-[>[data-align^=block]]:flex-col",
        "has-[>[data-align^=block]]:[&_input]:h-9",
        "has-[>[data-align^=block]]:[&_:has(input)]:h-auto",

        // Inline
        "has-[>[data-align=inline-start]]:[&_:is(input,textarea)]:ps-2",
        "has-[>[data-align=inline-end]]:[&_:is(input,textarea)]:pe-2",

        className
      )}
      {...props}
    />
  );
}

type InputGroupAddonProps = React.ComponentProps<"div"> &
  VariantProps<typeof inputGroupAddonVariants>;

function InputGroupAddon({
  className,
  align = "inline-start",
  onMouseDown,
  ...props
}: InputGroupAddonProps) {
  return (
    <div
      {...props}
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onMouseDown={(e) => {
        onMouseDown?.(e);
        if (e.defaultPrevented || e.button !== 0) return;
        if (!(e.target instanceof Element)) return;
        if (e.target.closest(INTERACTIVE_SELECTOR)) return;
        const input = e.currentTarget.parentElement?.querySelector<
          HTMLInputElement | HTMLTextAreaElement
        >("input:not([type=hidden]):not(:disabled), textarea:not(:disabled)");
        if (!input) return;
        e.preventDefault();
        if (input.ownerDocument.activeElement !== input) {
          input.focus();
        }
      }}
    />
  );
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="input-group-text"
      className={cn(
        "inline-flex items-center text-sm text-foreground/80",
        className
      )}
      {...props}
    />
  );
}

const InputGroup = Object.assign(InputGroupRoot, {
  Addon: InputGroupAddon,
  Text: InputGroupText,
});

export {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  inputGroupAddonVariants,
  type InputGroupProps,
  type InputGroupAddonProps,
  type InputVariant,
};
