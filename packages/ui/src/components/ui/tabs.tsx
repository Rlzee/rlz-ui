"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

function TabsRoot({ className, ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn(
        "flex min-h-0 min-w-0 gap-2",
        "data-[orientation=horizontal]:flex-col",
        "data-[orientation=vertical]:flex-row",
        className
      )}
      {...props}
    />
  );
}

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "relative z-0 flex shrink-0 gap-1",
        "data-[orientation=vertical]:flex-col",
        className
      )}
      {...props}
    />
  );
}

function TabsTab({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-tab"
      className={cn(
        "relative flex h-9 items-center justify-center border-0 px-3 text-sm font-medium break-keep whitespace-nowrap text-muted-foreground outline-none select-none",
        "before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-1 before:rounded-sm before:-outline-offset-1",
        "hover:text-foreground focus-visible:before:outline-2 data-active:text-foreground",
        "data-disabled:state-disabled",
        "data-[orientation=vertical]:justify-start",
        className
      )}
      {...props}
    />
  );
}

const tabsIndicatorVariants = cva(
  [
    "pointer-events-none absolute z-[-1]",
    "transition-[width,height,translate] duration-200 ease-in-out",
    "motion-reduce:transition-none",
    "data-[orientation=horizontal]:left-0",
    "data-[orientation=horizontal]:w-(--active-tab-width)",
    "data-[orientation=horizontal]:translate-x-(--active-tab-left)",
    "data-[orientation=vertical]:top-0",
    "data-[orientation=vertical]:h-(--active-tab-height)",
    "data-[orientation=vertical]:translate-y-(--active-tab-top)",
  ],
  {
    variants: {
      variant: {
        default: [
          "rounded-md bg-accent",
          "[:where(&[data-orientation=horizontal])]:top-1/2",
          "[:where(&[data-orientation=horizontal])]:h-(--active-tab-height)",
          "[:where(&[data-orientation=horizontal])]:-translate-y-1/2",
          "[:where(&[data-orientation=vertical])]:left-1/2",
          "[:where(&[data-orientation=vertical])]:w-(--active-tab-width)",
          "[:where(&[data-orientation=vertical])]:-translate-x-1/2",
        ],
        underline: [
          "bg-primary",
          "data-[orientation=horizontal]:bottom-0",
          "data-[orientation=horizontal]:h-0.5",
          "data-[orientation=vertical]:end-0",
          "data-[orientation=vertical]:w-0.5",
        ],
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

type TabsIndicatorProps = TabsPrimitive.Indicator.Props &
  VariantProps<typeof tabsIndicatorVariants>;

function TabsIndicator({
  className,
  variant = "default",
  ...props
}: TabsIndicatorProps) {
  return (
    <TabsPrimitive.Indicator
      data-slot="tabs-indicator"
      data-variant={variant}
      className={cn(tabsIndicatorVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsPanel({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-panel"
      className={cn(
        "min-h-0 min-w-0 flex-1 outline-none",
        "focus-visible:state-focus-ring",
        className
      )}
      {...props}
    />
  );
}

const TabsExports = Object.assign(TabsRoot, {
  List: TabsList,
  Tab: TabsTab,
  Indicator: TabsIndicator,
  Panel: TabsPanel,
});

export {
  TabsExports as Tabs,
  TabsRoot,
  TabsList,
  TabsTab,
  TabsIndicator,
  TabsPanel,
  tabsIndicatorVariants,
  type TabsIndicatorProps,
};
