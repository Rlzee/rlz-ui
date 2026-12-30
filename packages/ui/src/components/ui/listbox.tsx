"use client";

import { ListboxPreview as ListboxPrimitive } from "@base-ui/react/listbox";
import { Label } from "@rlzee/ui/components/ui/label";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { Check } from "lucide-react";
import { cn } from "cn";

const ListboxRoot: typeof ListboxPrimitive.Root = ListboxPrimitive.Root;

function ListboxLabel(props: ListboxPrimitive.Label.Props) {
  return (
    <ListboxPrimitive.Label
      data-slot="listbox-label"
      render={<Label />}
      {...props}
    />
  );
}

function ListboxList({
  className,
  scrollArea = true,
  scrollFade = true,
  scrollbarGutter = true,
  ...props
}: ListboxPrimitive.List.Props & {
  scrollArea?: boolean;
  scrollFade?: boolean;
  scrollbarGutter?: boolean;
}) {
  const list = (
    <ListboxPrimitive.List
      data-slot="listbox-list"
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
      <ScrollArea.Viewport
        render={list}
        scrollbarGutter={scrollbarGutter}
        scrollFade={scrollFade}
      />
      <ScrollArea.Scrollbar orientation="vertical">
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}

function ListboxItem({
  className,
  onPointerMove,
  ...props
}: ListboxPrimitive.Item.Props) {
  return (
    <ListboxPrimitive.Item
      data-slot="listbox-item"
      className={cn(
        "flex rounded-sm cursor-default items-center gap-2 py-2 pr-4 pl-2.5 text-sm leading-4 outline-none select-none [&_svg]:text-muted [&_svg]:size-4",
        "pointer-coarse:py-2.5 pointer-coarse:text-[0.925rem]",
        "data-disabled:state-disabled",
        "data-highlighted:relative data-highlighted:text-accent-foreground data-highlighted:z-0 data-highlighted:before:absolute data-highlighted:before:inset-x-1 data-highlighted:before:inset-y-0 data-highlighted:before:z-[-1] data-highlighted:before:rounded-sm data-highlighted:before:bg-accent/70",
        className
      )}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const item = event.currentTarget;
        if (
          event.pointerType === "mouse" &&
          !item.hasAttribute("data-disabled")
        ) {
          item.focus({ preventScroll: true });
        }
      }}
      {...props}
    />
  );
}

function ListboxItemIndicator({
  children,
  className,
  ...props
}: ListboxPrimitive.ItemIndicator.Props) {
  return (
    <ListboxPrimitive.ItemIndicator
      data-slot="listbox-item-indicator"
      keepMounted
      className={cn(
        "col-start-1 order-first invisible data-selected:visible",
        className
      )}
      {...props}
    >
      {children ?? <Check className="h-4 w-4" />}
    </ListboxPrimitive.ItemIndicator>
  );
}

function ListboxGroup({ className, ...props }: ListboxPrimitive.Group.Props) {
  return (
    <ListboxPrimitive.Group
      data-slot="listbox-group"
      className={cn("py-1", className)}
      {...props}
    />
  );
}

function ListboxGroupLabel({
  className,
  ...props
}: ListboxPrimitive.GroupLabel.Props) {
  return (
    <ListboxPrimitive.GroupLabel
      data-slot="listbox-group-label"
      className={cn(
        "px-2.5 py-1.5 text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

const ListboxExport = Object.assign(ListboxRoot, {
  Label: ListboxLabel,
  List: ListboxList,
  Item: ListboxItem,
  ItemIndicator: ListboxItemIndicator,
  Group: ListboxGroup,
  GroupLabel: ListboxGroupLabel,
});

export {
  ListboxExport as Listbox,
  ListboxLabel,
  ListboxList,
  ListboxItem,
  ListboxItemIndicator,
  ListboxGroup,
  ListboxGroupLabel,
};
