"use client";

import * as React from "react";
import { Dialog as CommandDialogPrimitive } from "@base-ui/react/dialog";
import { Backdrop } from "@rlzee/ui/components/base/backdrop";
import {
  Autocomplete,
  useAutocompleteFilter,
} from "@rlzee/ui/components/ui/autocomplete";
import { Shortcut } from "@rlzee/ui/components/base/shortcut";
import { cn } from "cn";

export const CommandCreateHandle = CommandDialogPrimitive.createHandle;

function CommandDialogRoot(props: CommandDialogPrimitive.Root.Props) {
  return <CommandDialogPrimitive.Root data-slot="command-dialog" {...props} />;
}

function CommandDialogPortal(props: CommandDialogPrimitive.Portal.Props) {
  return (
    <CommandDialogPrimitive.Portal
      data-slot="command-dialog-portal"
      {...props}
    />
  );
}

function CommandDialogTrigger(props: CommandDialogPrimitive.Trigger.Props) {
  return (
    <CommandDialogPrimitive.Trigger
      data-slot="command-dialog-trigger"
      {...props}
    />
  );
}

function CommandDialogBackdrop({
  className,
  blur,
  ...props
}: CommandDialogPrimitive.Backdrop.Props & { blur?: boolean }) {
  return (
    <CommandDialogPrimitive.Backdrop
      data-slot="command-dialog-backdrop"
      render={(renderProps, state) => (
        <Backdrop
          {...renderProps}
          blur={blur}
          className={cn(
            renderProps.className,
            typeof className === "function" ? className(state) : className
          )}
        />
      )}
      {...props}
    />
  );
}

function CommandDialogViewport({
  className,
  ...props
}: CommandDialogPrimitive.Viewport.Props) {
  const classes =
    "fixed inset-0 z-50 grid grid-rows-[1fr_auto_2fr] justify-items-center p-4";
  return (
    <CommandDialogPrimitive.Viewport
      data-slot="command-dialog-viewport"
      className={
        typeof className === "function"
          ? (state) => cn(classes, className(state))
          : cn(classes, className)
      }
      {...props}
    />
  );
}

function CommandDialogPopup({
  className,
  ...props
}: CommandDialogPrimitive.Popup.Props) {
  const classes = cn(
    "relative row-start-2 flex w-full max-w-xl min-h-0 min-w-0 flex-col",
    "-translate-y-[calc(1.25rem*var(--nested-dialogs))] scale-[calc(1-0.1*var(--nested-dialogs))]",
    "data-open:animate-in data-ending-style:animate-out data-ending-style:fade-out-0 data-open:fade-in-0 data-ending-style:zoom-out-95 data-open:zoom-in-95"
  );
  return (
    <CommandDialogPrimitive.Popup
      data-slot="command-dialog-popup"
      className={
        typeof className === "function"
          ? (state) => cn(classes, className(state))
          : cn(classes, className)
      }
      {...props}
    />
  );
}

type CommandDialogContentProps = CommandDialogPrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof CommandDialogBackdrop>;
  portalProps?: React.ComponentProps<typeof CommandDialogPortal>;
  viewportProps?: React.ComponentProps<typeof CommandDialogViewport>;
};

function CommandDialogContent({
  backdrop = true,
  backdropProps,
  portalProps,
  viewportProps,
  ...props
}: CommandDialogContentProps) {
  return (
    <CommandDialogPortal {...portalProps}>
      {backdrop && <CommandDialogBackdrop {...backdropProps} />}
      <CommandDialogViewport {...viewportProps}>
        <CommandDialogPopup {...props} />
      </CommandDialogViewport>
    </CommandDialogPortal>
  );
}

function CommandDialogTitle({
  className,
  ...props
}: CommandDialogPrimitive.Title.Props) {
  return (
    <CommandDialogPrimitive.Title
      data-slot="command-dialog-title"
      className={
        typeof className === "function"
          ? (state) => cn("sr-only", className(state))
          : cn("sr-only", className)
      }
      {...props}
    />
  );
}

function CommandDialogDescription({
  className,
  ...props
}: CommandDialogPrimitive.Description.Props) {
  return (
    <CommandDialogPrimitive.Description
      data-slot="command-dialog-description"
      className={
        typeof className === "function"
          ? (state) => cn("sr-only", className(state))
          : cn("sr-only", className)
      }
      {...props}
    />
  );
}

type CommandProps = React.ComponentProps<typeof Autocomplete> & {
  className?: string;
};

function CommandRoot({
  children,
  className,
  autoHighlight = "always",
  keepHighlight = true,
  ...props
}: CommandProps) {
  return (
    <div
      data-slot="command"
      className={cn(
        "flex size-full flex-col overflow-hidden rounded-lg bg-popover p-2 border",
        className
      )}
    >
      <Autocomplete
        autoHighlight={autoHighlight}
        inline
        keepHighlight={keepHighlight}
        open
        {...props}
      >
        {children}
      </Autocomplete>
    </div>
  );
}

function CommandInput({
  variant = "secondary",
  ...props
}: React.ComponentProps<typeof Autocomplete.Input>) {
  return (
    <Autocomplete.Input
      variant={variant}
      data-slot="command-input"
      {...props}
    />
  );
}

function CommandEmpty({
  className,
  ...props
}: React.ComponentProps<typeof Autocomplete.Empty>) {
  return (
    <Autocomplete.Empty
      className={cn("not-empty:py-6", className)}
      data-slot="command-empty"
      {...props}
    />
  );
}

function CommandList({
  className,
  ...props
}: React.ComponentProps<typeof Autocomplete.List>) {
  return (
    <Autocomplete.List
      data-slot="command-list"
      className={cn("relative min-h-0 bg-clip-padding max-h-80", className)}
      {...props}
    />
  );
}

function CommandGroup(props: React.ComponentProps<typeof Autocomplete.Group>) {
  return <Autocomplete.Group data-slot="command-group" {...props} />;
}

function CommandGroupLabel(
  props: React.ComponentProps<typeof Autocomplete.GroupLabel>
) {
  return <Autocomplete.GroupLabel data-slot="command-group-label" {...props} />;
}

const CommandCollection: typeof Autocomplete.Collection =
  Autocomplete.Collection;

function CommandItem({
  className,
  ...props
}: React.ComponentProps<typeof Autocomplete.Item>) {
  return (
    <Autocomplete.Item
      className={cn("group/command-item pl-3 py-2.5", className)}
      data-slot="command-item"
      {...props}
    />
  );
}

function CommandSeparator(
  props: React.ComponentProps<typeof Autocomplete.Separator>
) {
  return <Autocomplete.Separator data-slot="command-separator" {...props} />;
}

function CommandShortcut({
  className,
  ...props
}: React.ComponentProps<typeof Shortcut>) {
  return (
    <Shortcut
      data-slot="command-shortcut"
      className={cn(
        "group-hover/command-item:text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

function CommandFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="command-footer"
      className={cn(
        "flex items-center justify-between text-xs text-muted-foreground gap-2 px-3 py-3 rounded-b-lg bg-background -mx-2 -mb-2 border-t border-t-border/50",
        className
      )}
      {...props}
    />
  );
}

export const useCommandFilter = useAutocompleteFilter;

const CommandDialogExports = Object.assign(CommandDialogRoot, {
  Portal: CommandDialogPortal,
  Trigger: CommandDialogTrigger,
  Backdrop: CommandDialogBackdrop,
  Viewport: CommandDialogViewport,
  Popup: CommandDialogPopup,
  Content: CommandDialogContent,
  Title: CommandDialogTitle,
  Description: CommandDialogDescription,
});

const CommandExports = Object.assign(CommandRoot, {
  Input: CommandInput,
  List: CommandList,
  Empty: CommandEmpty,
  Group: CommandGroup,
  GroupLabel: CommandGroupLabel,
  Collection: CommandCollection,
  Item: CommandItem,
  Separator: CommandSeparator,
  Shortcut: CommandShortcut,
  Footer: CommandFooter,
});

export {
  CommandExports as Command,
  CommandDialogExports as CommandDialog,
  CommandDialogPortal,
  CommandDialogViewport,
  CommandDialogTrigger,
  CommandDialogBackdrop,
  CommandDialogPopup,
  CommandDialogContent,
  CommandDialogTitle,
  CommandDialogDescription,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandItem,
  CommandSeparator,
  CommandShortcut,
  CommandFooter,
  type CommandProps,
  type CommandDialogContentProps,
};
