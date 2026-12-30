"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { type ButtonProps, buttonVariants } from "@rlzee/ui/components/ui/button";
import { cn } from "cn";
import { ChevronDown, Check } from "lucide-react";

type SelectTriggerProps = SelectPrimitive.Trigger.Props & {
  size?: Exclude<
    NonNullable<ButtonProps["size"]>,
    "icon-xs" | "icon-sm" | "icon-md" | "icon-lg" | "icon-xl"
  >;
};

type SelectSize = NonNullable<SelectTriggerProps["size"]>;

const SelectSizeContext = React.createContext<{
  size: SelectSize;
  setSize: (size: SelectSize) => void;
}>({ size: "md", setSize: () => {} });

function SelectRoot<Value, Multiple extends boolean | undefined = false>(
  props: SelectPrimitive.Root.Props<Value, Multiple>
) {
  const [size, setSize] = React.useState<SelectSize>("md");
  const context = React.useMemo(() => ({ size, setSize }), [size]);

  return (
    <SelectSizeContext.Provider value={context}>
      <SelectPrimitive.Root {...props} />
    </SelectSizeContext.Provider>
  );
}

function SelectTrigger({ size = "md", className, ...props }: SelectTriggerProps) {
  const { setSize } = React.useContext(SelectSizeContext);

  React.useEffect(() => {
    setSize(size);
  }, [setSize, size]);

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        buttonVariants({ size, variant: "outline" }),
        "relative w-full min-w-36 select-none justify-between gap-2 not-dark:bg-clip-padding text-left text-foreground",
        "data-popup-open:bg-accent data-popup-open:text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn(
        "truncate data-placeholder:text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

type SelectIconProps = SelectPrimitive.Icon.Props & {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

function SelectIcon({
  children,
  className,
  icon: Icon = ChevronDown,
  ...props
}: SelectIconProps) {
  return (
    <SelectPrimitive.Icon
      data-slot="select-icon"
      className={cn("text-muted-foreground", className)}
      {...props}
    >
      {children ?? <Icon className="size-4" aria-hidden="true" />}
    </SelectPrimitive.Icon>
  );
}

function SelectPortal(props: SelectPrimitive.Portal.Props) {
  return <SelectPrimitive.Portal data-slot="select-portal" {...props} />;
}

function SelectBackdrop({
  className,
  ...props
}: SelectPrimitive.Backdrop.Props) {
  return (
    <SelectPrimitive.Backdrop
      data-slot="select-backdrop"
      className={cn("fixed inset-0", className)}
      {...props}
    />
  );
}

function SelectPositioner({
  className,
  ...props
}: SelectPrimitive.Positioner.Props) {
  return (
    <SelectPrimitive.Positioner
      data-slot="select-positioner"
      className={cn("outline-none select-none z-60", className)}
      {...props}
    />
  );
}

function SelectScrollUpArrow({
  className,
  ...props
}: SelectPrimitive.ScrollUpArrow.Props) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-arrow"
      className={cn(
        "top-0 z-1 flex h-4 w-full cursor-default items-center justify-center rounded-md bg-foreground text-center text-xs before:absolute data-[side=none]:before:-top-full before:left-0 before:h-full before:content-['']",
        className
      )}
      {...props}
    />
  );
}

function SelectScrollDownArrow({
  className,
  ...props
}: SelectPrimitive.ScrollDownArrow.Props) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-arrow"
      className={cn(
        "bottom-0 z-1 flex h-4 w-full cursor-default items-center justify-center rounded-md bg-foreground text-center text-xs before:absolute before:left-0 before:h-full before:w-full before:content-[''] data-[side=none]:before:-bottom-full",
        className
      )}
      {...props}
    />
  );
}

function SelectPopup({ className, ...props }: SelectPrimitive.Popup.Props) {
  const { size } = React.useContext(SelectSizeContext);

  return (
    <SelectPrimitive.Popup
      data-slot="select-popup"
      data-size={size}
      className={cn(
        "relative flex flex-col border group w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) bg-clip-padding rounded-md bg-popover text-popover-foreground shadow-md",
        "[--radius-md:clamp(0px,calc(var(--radius)_-_2px),16px)] [--radius-sm:clamp(0px,calc(var(--radius)_-_4px),12px)]",
        className
      )}
      {...props}
    />
  );
}

type SelectContentProps = SelectPrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof SelectBackdrop>;
  portalProps?: React.ComponentProps<typeof SelectPortal>;
  positionerProps?: React.ComponentProps<typeof SelectPositioner>;
};

function SelectContent({
  backdrop = false,
  backdropProps,
  portalProps,
  positionerProps,
  ...props
}: SelectContentProps) {
  return (
    <SelectPortal {...portalProps}>
      {backdrop && <SelectBackdrop {...backdropProps} />}

      <SelectPositioner
        sideOffset={4}
        side="bottom"
        align="start"
        alignOffset={0}
        alignItemWithTrigger
        {...positionerProps}
      >
        <SelectPopup {...props} />
      </SelectPositioner>
    </SelectPortal>
  );
}

type SelectListProps = SelectPrimitive.List.Props & {
  scrollArea?: boolean;
};

function SelectList({
  className,
  scrollArea = true,
  ...props
}: SelectListProps) {
  const list = (
    <SelectPrimitive.List
      data-slot="select-list"
      className={cn(
        "relative min-h-0 flex-1 overflow-y-auto py-1 scroll-py-6 max-h-(--available-height)",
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

function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        // Match the trigger's text inset: Base UI aligns ItemText with Value.
        // Keep the indicator absolute so it does not shift that alignment.
        "relative flex cursor-default items-center gap-3 py-2 pl-3 pr-9 text-sm leading-4 outline-none select-none",
        "group-data-[size=xs]:pl-2 group-data-[size=lg]:pl-4 group-data-[size=xl]:pl-4",
        "pointer-coarse:py-2.5 pointer-coarse:text-[0.925rem]",
        "hover:relative hover:text-accent-foreground hover:z-0 hover:before:absolute hover:before:inset-x-1 hover:before:inset-y-0 hover:before:z-[-1] hover:before:rounded-sm hover:before:bg-accent/70",
        "data-highlighted:relative data-highlighted:text-accent-foreground data-highlighted:z-0 data-highlighted:before:absolute data-highlighted:before:inset-x-1 data-highlighted:before:inset-y-0 data-highlighted:before:z-[-1] data-highlighted:before:rounded-sm data-highlighted:before:bg-accent/70",
        "data-disabled:state-disabled data-disabled:pointer-events-none",
        className
      )}
      {...props}
    >
      {typeof children === "string" || typeof children === "number" ? (
        <SelectItemText>{children}</SelectItemText>
      ) : (
        children
      )}
    </SelectPrimitive.Item>
  );
}

function SelectItemText({
  className,
  ...props
}: SelectPrimitive.ItemText.Props) {
  return (
    <SelectPrimitive.ItemText
      data-slot="select-item-text"
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  );
}

function SelectItemIndicator({
  children,
  className,
  ...props
}: SelectPrimitive.ItemIndicator.Props) {
  return (
    <SelectPrimitive.ItemIndicator
      data-slot="select-item-indicator"
      keepMounted
      className={cn(
        "absolute right-3 top-1/2 -translate-y-1/2 invisible data-selected:visible",
        className
      )}
      {...props}
    >
      {children ?? <Check className="size-4" aria-hidden="true" />}
    </SelectPrimitive.ItemIndicator>
  );
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("my-1 h-px bg-border mx-2 last:hidden", className)}
      {...props}
    />
  );
}

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("py-1", className)}
      {...props}
    />
  );
}

function SelectGroupLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-group-label"
      className={cn(
        "px-2.5 py-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

const SelectExports = Object.assign(SelectRoot, {
  Trigger: SelectTrigger,
  Value: SelectValue,
  Icon: SelectIcon,
  Portal: SelectPortal,
  Backdrop: SelectBackdrop,
  Positioner: SelectPositioner,
  ScrollUp: SelectScrollUpArrow,
  ScrollDown: SelectScrollDownArrow,
  Popup: SelectPopup,
  Content: SelectContent,
  List: SelectList,
  Item: SelectItem,
  ItemText: SelectItemText,
  ItemIndicator: SelectItemIndicator,
  Separator: SelectSeparator,
  Group: SelectGroup,
  GroupLabel: SelectGroupLabel,
});

export {
  SelectExports as Select,
  SelectTrigger,
  SelectValue,
  SelectIcon,
  SelectPortal,
  SelectBackdrop,
  SelectPositioner,
  SelectScrollUpArrow,
  SelectScrollDownArrow,
  SelectPopup,
  SelectContent,
  SelectList,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
  SelectSeparator,
  SelectGroup,
  SelectGroupLabel,
  type SelectTriggerProps,
  type SelectIconProps,
  type SelectContentProps,
  type SelectListProps,
};
