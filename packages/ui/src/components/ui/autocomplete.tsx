"use client";

import * as React from "react";
import { Autocomplete as AutocompletePrimitive } from "@base-ui/react/autocomplete";
import { Input, type InputProps } from "@rlzee/ui/components/ui/input";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { PopupArrow } from "@rlzee/ui/components/base/popup-arrow";
import { cn } from "cn";
import { ChevronDown, X } from "lucide-react";

const AutocompleteRoot: typeof AutocompletePrimitive.Root =
  AutocompletePrimitive.Root;

function AutocompleteTrigger(props: AutocompletePrimitive.Trigger.Props) {
  return (
    <AutocompletePrimitive.Trigger
      data-slot="autocomplete-trigger"
      {...props}
    />
  );
}

function AutocompleteInput({
  variant,
  clearable = false,
  className,
  ...props
}: AutocompletePrimitive.Input.Props & {
  variant?: InputProps["variant"];
  clearable?: boolean;
  ref?: React.Ref<HTMLInputElement>;
}) {
  const input = (
    <AutocompletePrimitive.Input
      data-slot="autocomplete-input"
      render={
        <Input variant={variant} className="w-full has-disabled:opacity-50" />
      }
      className={cn(
        "h-9 [:where(&:not([data-variant=ghost]))]:data-popup-open:bg-secondary",
        className
      )}
      {...props}
    />
  );

  if (!clearable) return input;

  return (
    <div className="relative [&>input]:pr-10 w-auto">
      {input}
      <div className="absolute right-2.5 bottom-0 flex h-9 items-center gap-1">
        <AutocompleteClear />
      </div>
    </div>
  );
}

function AutocompleteValue(props: AutocompletePrimitive.Value.Props) {
  return (
    <AutocompletePrimitive.Value data-slot="autocomplete-value" {...props} />
  );
}

function AutocompleteClear({
  className,
  ...props
}: AutocompletePrimitive.Clear.Props) {
  return (
    <AutocompletePrimitive.Clear
      data-slot="autocomplete-clear"
      className={cn(
        "cursor-pointer flex text-muted-foreground hover:text-foreground",
        className
      )}
      {...props}
    >
      <X className="h-3.5 w-3.5" />
    </AutocompletePrimitive.Clear>
  );
}

function AutocompleteIcon({
  className,
  icon: Icon = ChevronDown,
  ...props
}: AutocompletePrimitive.Icon.Props & {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}) {
  return (
    <AutocompletePrimitive.Icon
      data-slot="autocomplete-icon"
      className={cn("flex", className)}
      {...props}
    >
      <Icon className="h-4 w-4" />
    </AutocompletePrimitive.Icon>
  );
}

function AutocompletePortal(props: AutocompletePrimitive.Portal.Props) {
  return (
    <AutocompletePrimitive.Portal data-slot="autocomplete-portal" {...props} />
  );
}

function AutocompleteBackdrop({
  className,
  ...props
}: AutocompletePrimitive.Backdrop.Props) {
  return (
    <AutocompletePrimitive.Backdrop
      data-slot="autocomplete-backdrop"
      className={cn("fixed inset-0", className)}
      {...props}
    />
  );
}

function AutocompletePositioner({
  className,
  ...props
}: AutocompletePrimitive.Positioner.Props) {
  return (
    <AutocompletePrimitive.Positioner
      data-slot="autocomplete-positioner"
      className={cn("outline-none select-none z-10", className)}
      {...props}
    />
  );
}

function AutocompletePopup({
  className,
  ...props
}: AutocompletePrimitive.Popup.Props) {
  return (
    <AutocompletePrimitive.Popup
      data-slot="autocomplete-popup"
      className={cn(
        "border group w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) bg-clip-padding rounded-md bg-popover text-foreground shadow-md",
        "[--radius-md:clamp(0px,calc(var(--radius)_-_2px),16px)] [--radius-sm:clamp(0px,calc(var(--radius)_-_4px),12px)]",
        "data-open:animate-in data-ending-style:animate-out data-ending-style:fade-out-0 data-open:fade-in-0 data-ending-style:zoom-out-95 data-open:zoom-in-95",
        "data-disabled:state-disabled",
        "has-data-[slot=autocomplete-input]:p-2 **:data-[slot=input-control]:has-focus-visible:ring-0 **:data-[slot=input-control]:has-focus-visible:border-border",
        className
      )}
      {...props}
    />
  );
}

type AutocompleteContentProps = AutocompletePrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof AutocompleteBackdrop>;
  portalProps?: React.ComponentProps<typeof AutocompletePortal>;
  positionerProps?: React.ComponentProps<typeof AutocompletePositioner>;
};

function AutocompleteContent({
  backdrop = false,
  backdropProps,
  portalProps,
  positionerProps,
  ...props
}: AutocompleteContentProps) {
  return (
    <AutocompletePortal {...portalProps}>
      {backdrop && <AutocompleteBackdrop {...backdropProps} />}

      <AutocompletePositioner sideOffset={6} {...positionerProps}>
        <AutocompletePopup {...props} />
      </AutocompletePositioner>
    </AutocompletePortal>
  );
}

function AutocompleteArrow(props: AutocompletePrimitive.Arrow.Props) {
  return (
    <AutocompletePrimitive.Arrow
      data-slot="autocomplete-arrow"
      render={<PopupArrow border={2} />}
      {...props}
    />
  );
}

function AutocompleteStatus({
  className,
  ...props
}: AutocompletePrimitive.Status.Props) {
  return (
    <AutocompletePrimitive.Status
      data-slot="autocomplete-status"
      className={cn(
        "text-center text-sm text-muted-foreground empty:hidden my-2",
        className
      )}
      {...props}
    />
  );
}

function AutocompleteEmpty({
  className,
  ...props
}: AutocompletePrimitive.Empty.Props) {
  return (
    <AutocompletePrimitive.Empty
      data-slot="autocomplete-empty"
      className={cn(
        "text-center text-sm text-muted-foreground empty:m-0 empty:p-0 my-2",
        className
      )}
      {...props}
    />
  );
}

function AutocompleteList({
  className,
  scrollArea = true,
  ...props
}: AutocompletePrimitive.List.Props & {
  scrollArea?: boolean;
}) {
  const list = (
    <AutocompletePrimitive.List
      data-slot="autocomplete-list"
      className={cn(
        "relative min-h-0 flex-1 overflow-y-auto py-1 scroll-py-6 max-h-(--available-height) data-empty:hidden",
        className
      )}
      {...props}
    />
  );

  if (!scrollArea) return list;

  return (
    <ScrollArea.Root className="min-h-0 flex-1">
      <ScrollArea.Viewport render={list} scrollbarGutter scrollFade />
      <ScrollArea.Scrollbar orientation="vertical">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}

function AutocompleteItem({
  className,
  ...props
}: AutocompletePrimitive.Item.Props) {
  return (
    <AutocompletePrimitive.Item
      data-slot="autocomplete-item"
      className={cn(
        "flex cursor-default items-center gap-2 py-2 pr-4 pl-2.5 text-sm leading-4 outline-none select-none [&_svg]:text-muted [&_svg]:size-4",
        "group-data-[side=none]:pr-12 group-data-[side=none]:text-base group-data-[side=none]:leading-4",
        "pointer-coarse:py-2.5 pointer-coarse:text-[0.925rem]",
        "hover:before:absolute hover:text-accent-foreground hover:before:inset-x-1 hover:before:inset-y-0 hover:before:rounded-sm hover:before:z-[-1] hover:before:bg-accent/70",
        "data-highlighted:relative hover:relative data-highlighted:text-accent-foreground data-highlighted:z-0 hover:z-0 data-highlighted:before:absolute data-highlighted:before:inset-x-1 data-highlighted:before:inset-y-0 data-highlighted:before:z-[-1] data-highlighted:before:rounded-sm data-highlighted:before:bg-accent/70",
        className
      )}
      {...props}
    />
  );
}

function AutocompleteSeparator({
  className,
  ...props
}: AutocompletePrimitive.Separator.Props) {
  return (
    <AutocompletePrimitive.Separator
      data-slot="autocomplete-separator"
      className={cn("my-1 h-px bg-border mx-2 last:hidden", className)}
      {...props}
    />
  );
}

function AutocompleteGroup({
  className,
  ...props
}: AutocompletePrimitive.Group.Props) {
  return (
    <AutocompletePrimitive.Group
      data-slot="autocomplete-group"
      className={cn("py-1", className)}
      {...props}
    />
  );
}

function AutocompleteGroupLabel({
  className,
  ...props
}: AutocompletePrimitive.GroupLabel.Props) {
  return (
    <AutocompletePrimitive.GroupLabel
      data-slot="autocomplete-group-label"
      className={cn(
        "px-2.5 py-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

function AutocompleteRow({
  className,
  ...props
}: AutocompletePrimitive.Row.Props) {
  return (
    <AutocompletePrimitive.Row
      data-slot="autocomplete-row"
      className={cn("grid", className)}
      {...props}
    />
  );
}

function AutocompleteCollection(props: AutocompletePrimitive.Collection.Props) {
  return (
    <AutocompletePrimitive.Collection
      data-slot="autocomplete-collection"
      {...props}
    />
  );
}

const useAutocompleteFilter = AutocompletePrimitive.useFilter;

const useAutoCompleteFilteredItems = AutocompletePrimitive.useFilteredItems;

const AutocompleteExports = Object.assign(AutocompleteRoot, {
  Trigger: AutocompleteTrigger,
  Input: AutocompleteInput,
  Value: AutocompleteValue,
  Clear: AutocompleteClear,
  Icon: AutocompleteIcon,
  Portal: AutocompletePortal,
  Backdrop: AutocompleteBackdrop,
  Positioner: AutocompletePositioner,
  Popup: AutocompletePopup,
  Content: AutocompleteContent,
  Arrow: AutocompleteArrow,
  Status: AutocompleteStatus,
  Empty: AutocompleteEmpty,
  List: AutocompleteList,
  Item: AutocompleteItem,
  Separator: AutocompleteSeparator,
  Group: AutocompleteGroup,
  GroupLabel: AutocompleteGroupLabel,
  Row: AutocompleteRow,
  Collection: AutocompleteCollection,
});

export {
  AutocompleteExports as Autocomplete,
  AutocompleteTrigger,
  AutocompleteInput,
  AutocompleteValue,
  AutocompleteClear,
  AutocompleteIcon,
  AutocompletePortal,
  AutocompleteBackdrop,
  AutocompletePositioner,
  AutocompletePopup,
  AutocompleteContent,
  AutocompleteArrow,
  AutocompleteStatus,
  AutocompleteEmpty,
  AutocompleteList,
  AutocompleteItem,
  AutocompleteSeparator,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteRow,
  AutocompleteCollection,
  useAutocompleteFilter,
  useAutoCompleteFilteredItems,
  type AutocompleteContentProps,
};
