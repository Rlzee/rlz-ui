"use client";

import * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";

import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { Input, type InputProps } from "@rlzee/ui/components/ui/input";
import { PopupArrow } from "@rlzee/ui/components/base/popup-arrow";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "cn";

export const ComboboxContext = React.createContext<{
  chipsRef: React.RefObject<Element | null> | null;
  multiple: boolean;
}>({
  chipsRef: null,
  multiple: false,
});

function ComboboxRoot<Value, Multiple extends boolean | undefined = false>(
  props: ComboboxPrimitive.Root.Props<Value, Multiple>
): React.ReactElement {
  const chipsRef = React.useRef<Element | null>(null);
  return (
    <ComboboxContext.Provider value={{ chipsRef, multiple: !!props.multiple }}>
      <ComboboxPrimitive.Root {...props} />
    </ComboboxContext.Provider>
  );
}

function ComboboxTrigger(props: ComboboxPrimitive.Trigger.Props) {
  return <ComboboxPrimitive.Trigger data-slot="combobox-trigger" {...props} />;
}

const ComboboxValue: typeof ComboboxPrimitive.Value = ComboboxPrimitive.Value;

function ComboboxClear({ className, ...props }: ComboboxPrimitive.Clear.Props) {
  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      className={cn(
        "cursor-pointer flex text-muted hover:text-foreground",
        className
      )}
      {...props}
    >
      <X className="h-3.5 w-3.5" />
    </ComboboxPrimitive.Clear>
  );
}

function ComboboxInput({
  variant,
  className,
  ...props
}: ComboboxPrimitive.Input.Props & {
  variant?: InputProps["variant"];
  ref?: React.Ref<HTMLInputElement>;
}) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-input"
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
}

function ComboboxIcon({
  className,
  icon: Icon = ChevronDown,
  ...props
}: ComboboxPrimitive.Icon.Props & {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}) {
  return (
    <ComboboxPrimitive.Icon
      data-slot="combobox-icon"
      className={cn("flex text-muted group-hover:text-foreground", className)}
      {...props}
    >
      <Icon className="h-4 w-4" />
    </ComboboxPrimitive.Icon>
  );
}

function ComboboxField({
  clearable = false,
  icon = ChevronDown,
  className,
  ...props
}: React.ComponentProps<typeof ComboboxInput> & {
  clearable?: boolean;
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  className?: string;
}) {
  return (
    <ComboboxPrimitive.InputGroup
      data-slot="combobox-input-group"
      className={cn(
        "relative flex items-center [&>input]:pe-10",
        "has-disabled:state-disabled [&>input]:disabled:opacity-100",
        className
      )}
    >
      <ComboboxInput {...props} />

      <div className="absolute inset-y-0 right-3 flex items-center">
        <ComboboxPrimitive.Trigger className="group has-[+[data-slot=combobox-clear]]:hidden">
          <ComboboxIcon icon={icon} />
        </ComboboxPrimitive.Trigger>
        {clearable && <ComboboxClear />}
      </div>
    </ComboboxPrimitive.InputGroup>
  );
}

function ComboboxBackdrop({
  className,
  ...props
}: ComboboxPrimitive.Backdrop.Props) {
  return (
    <ComboboxPrimitive.Backdrop
      data-slot="combobox-backdrop"
      className={cn("fixed inset-0", className)}
      {...props}
    />
  );
}

function ComboboxPositioner({
  className,
  ...props
}: ComboboxPrimitive.Positioner.Props) {
  return (
    <ComboboxPrimitive.Positioner
      data-slot="combobox-positioner"
      className={cn("outline-none select-none z-10", className)}
      {...props}
    />
  );
}

function ComboboxPortal(props: ComboboxPrimitive.Portal.Props) {
  return <ComboboxPrimitive.Portal data-slot="combobox-portal" {...props} />;
}

function ComboboxPopup({ className, ...props }: ComboboxPrimitive.Popup.Props) {
  return (
    <ComboboxPrimitive.Popup
      data-slot="combobox-popup"
      className={cn(
        "border group w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) bg-clip-padding rounded-md bg-popover text-popover-foreground shadow-md",
        "[--radius-md:clamp(0px,calc(var(--radius)_-_2px),16px)] [--radius-sm:clamp(0px,calc(var(--radius)_-_4px),12px)]",
        "data-open:animate-in data-ending-style:animate-out data-ending-style:fade-out-0 data-open:fade-in-0 data-ending-style:zoom-out-95 data-open:zoom-in-95",
        "has-data-[slot=combobox-input]:p-2",
        className
      )}
      {...props}
    />
  );
}

type ComboboxContentProps = ComboboxPrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof ComboboxBackdrop>;
  portalProps?: React.ComponentProps<typeof ComboboxPortal>;
  positionerProps?: React.ComponentProps<typeof ComboboxPositioner>;
};

function ComboboxContent({
  backdrop = false,
  backdropProps,
  portalProps,
  positionerProps,
  ...props
}: ComboboxContentProps) {
  const { chipsRef, multiple } = React.useContext(ComboboxContext);

  return (
    <ComboboxPortal {...portalProps}>
      {backdrop && <ComboboxBackdrop {...backdropProps} />}

      <ComboboxPositioner
        sideOffset={6}
        {...positionerProps}
        anchor={
          positionerProps?.anchor ??
          (multiple ? chipsRef : undefined)
        }
      >
        <ComboboxPopup {...props} />
      </ComboboxPositioner>
    </ComboboxPortal>
  );
}

function ComboboxArrow(props: ComboboxPrimitive.Arrow.Props) {
  return (
    <ComboboxPrimitive.Arrow
      data-slot="combobox-arrow"
      render={<PopupArrow border={2} />}
      {...props}
    />
  );
}

function ComboboxStatus({
  className,
  ...props
}: ComboboxPrimitive.Status.Props) {
  return (
    <ComboboxPrimitive.Status
      data-slot="combobox-status"
      className={cn(
        "text-center text-sm text-muted-foreground empty:hidden my-2",
        className
      )}
      {...props}
    />
  );
}

function ComboboxEmpty({ className, ...props }: ComboboxPrimitive.Empty.Props) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn(
        "text-center text-sm text-muted-foreground empty:m-0 empty:p-0 my-2",
        className
      )}
      {...props}
    />
  );
}

function ComboboxList({
  className,
  scrollArea = true,
  ...props
}: ComboboxPrimitive.List.Props & {
  scrollArea?: boolean;
}) {
  const list = (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "relative min-h-0 flex-1 overflow-y-auto py-1 scroll-py-6 max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] data-empty:hidden",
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

function ComboboxItem({ className, ...props }: ComboboxPrimitive.Item.Props) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        "has-data-[slot=combobox-item-indicator]:grid has-data-[slot=combobox-item-indicator]:grid-cols-[0.75rem_1fr]",
        "flex cursor-default items-center gap-3 py-2 pl-3 text-sm leading-4 outline-none select-none",
        "pointer-coarse:py-2.5 pointer-coarse:text-[0.925rem]",
        "hover:relative hover:text-accent-foreground hover:z-0 hover:before:absolute hover:before:inset-x-1 hover:before:inset-y-0 hover:before:z-[-1] hover:before:rounded-sm hover:before:bg-accent/70",
        "data-highlighted:relative data-highlighted:text-accent-foreground data-highlighted:z-0 data-highlighted:before:absolute data-highlighted:before:inset-x-1 data-highlighted:before:inset-y-0 data-highlighted:before:z-[-1] data-highlighted:before:rounded-sm data-highlighted:before:bg-accent/70",
        className
      )}
      {...props}
    />
  );
}

function ComboboxIndicator({
  children,
  className,
  ...props
}: ComboboxPrimitive.ItemIndicator.Props) {
  return (
    <ComboboxPrimitive.ItemIndicator
      data-slot="combobox-item-indicator"
      keepMounted
      className={cn(
        "col-start-1 order-first invisible data-selected:visible",
        className
      )}
      {...props}
    >
      {children ?? <Check className="h-4 w-4" />}
    </ComboboxPrimitive.ItemIndicator>
  );
}

function ComboboxItemText({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="combobox-item-text"
      className={cn("col-start-2 order-last", className)}
      {...props}
    />
  );
}

function ComboboxSeparator({
  className,
  ...props
}: ComboboxPrimitive.Separator.Props) {
  return (
    <ComboboxPrimitive.Separator
      data-slot="combobox-separator"
      className={cn("my-1 h-px bg-border mx-2 last:hidden", className)}
      {...props}
    />
  );
}

function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  return (
    <ComboboxPrimitive.Group
      data-slot="combobox-group"
      className={cn("py-1", className)}
      {...props}
    />
  );
}

function ComboboxGroupLabel({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-group-label"
      className={cn(
        "px-2.5 py-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

const ComboboxCollection: typeof ComboboxPrimitive.Collection =
  ComboboxPrimitive.Collection;

function ComboboxRow(props: ComboboxPrimitive.Row.Props) {
  return <ComboboxPrimitive.Row data-slot="combobox-row" {...props} />;
}

function ComboboxChips({
  className,
  style,
  render,
  ref,
  ...props
}: React.ComponentProps<typeof ComboboxPrimitive.Chips>) {
  const { chipsRef } = React.useContext(ComboboxContext);

  const mergedRef = React.useCallback(
    (element: HTMLDivElement | null) => {
      if (chipsRef) {
        chipsRef.current = element;
      }
      if (typeof ref === "function") {
        const cleanup = ref(element);
        if (typeof cleanup === "function") {
          return () => {
            if (chipsRef) {
              chipsRef.current = null;
            }
            cleanup();
          };
        }
      } else if (ref) {
        ref.current = element;
      }
    },
    [chipsRef, ref]
  );

  const defaultProps: React.ComponentProps<"div"> = {
    onMouseDown: (e) => {
      if (e.defaultPrevented || !chipsRef?.current) return;
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('[data-slot="combobox-chip"]')) return;
      e.preventDefault();
      const input = chipsRef.current.querySelector<HTMLInputElement>("input");
      if (input && document.activeElement !== input) {
        input.focus();
      }
    },
  };

  const chipsClassName =
    "relative inline-flex min-h-9 w-full flex-wrap gap-1 rounded-md border bg-input text-sm p-[calc(--spacing(1)-1px)] outline-none *:min-h-7 focus-within:state-focus-ring has-aria-invalid:state-invalid has-disabled:state-disabled";

  return (
    <ComboboxPrimitive.Chips
      data-slot="combobox-chips"
      {...mergeProps<"div">(defaultProps, props)}
      className={
        typeof className === "function"
          ? (state) => cn(chipsClassName, className(state))
          : cn(chipsClassName, className)
      }
      style={style}
      render={render}
      ref={mergedRef}
    />
  );
}

function ComboboxChip({ className, ...props }: ComboboxPrimitive.Chip.Props) {
  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        "flex items-center rounded-[calc(var(--radius-md)-1px)] bg-accent ps-2 font-medium text-accent-foreground text-sm outline-none [&_svg]:size-4",
        className
      )}
      {...props}
    />
  );
}

function ComboboxChipRemove({
  className,
  ...props
}: ComboboxPrimitive.ChipRemove.Props) {
  return (
    <ComboboxPrimitive.ChipRemove
      data-slot="combobox-chip-remove"
      className={cn(
        "h-full shrink-0 cursor-pointer px-1 text-muted-foreground",
        className
      )}
      {...props}
    >
      <X />
    </ComboboxPrimitive.ChipRemove>
  );
}

function ComboboxChipsInput({
  className,
  ...props
}: ComboboxPrimitive.Input.Props & {
  ref?: React.Ref<HTMLInputElement>;
}) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-chips-input"
      className={cn(
        "min-w-12 flex-1 ps-3 outline-none [[data-slot=combobox-chip]+&]:ps-0.5",
        className
      )}
      {...props}
    />
  );
}

const useComboboxFilter = ComboboxPrimitive.useFilter;

const useComboboxFilteredItems = ComboboxPrimitive.useFilteredItems;

const ComboboxExports = Object.assign(ComboboxRoot, {
  Value: ComboboxValue,
  Input: ComboboxInput,
  Clear: ComboboxClear,
  Trigger: ComboboxTrigger,
  Field: ComboboxField,
  Icon: ComboboxIcon,
  Portal: ComboboxPortal,
  Backdrop: ComboboxBackdrop,
  Positioner: ComboboxPositioner,
  Popup: ComboboxPopup,
  Content: ComboboxContent,
  Arrow: ComboboxArrow,
  Empty: ComboboxEmpty,
  Status: ComboboxStatus,
  List: ComboboxList,
  Item: ComboboxItem,
  ItemText: ComboboxItemText,
  ItemIndicator: ComboboxIndicator,
  Separator: ComboboxSeparator,
  Group: ComboboxGroup,
  GroupLabel: ComboboxGroupLabel,
  Collection: ComboboxCollection,
  Row: ComboboxRow,
  Chips: ComboboxChips,
  ChipsInput: ComboboxChipsInput,
  Chip: ComboboxChip,
  ChipRemove: ComboboxChipRemove,
});

export {
  ComboboxExports as Combobox,
  ComboboxArrow,
  ComboboxPortal,
  ComboboxBackdrop,
  ComboboxPositioner,
  ComboboxPopup,
  ComboboxContent,
  ComboboxTrigger,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxSeparator,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxCollection,
  ComboboxRow,
  ComboboxIndicator,
  ComboboxValue,
  ComboboxClear,
  ComboboxIcon,
  ComboboxEmpty,
  ComboboxStatus,
  ComboboxList,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChipsInput,
  ComboboxField,
  useComboboxFilter,
  useComboboxFilteredItems,
  type ComboboxContentProps,
};
