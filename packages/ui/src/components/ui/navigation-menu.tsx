"use client";

import type * as React from "react";
import { NavigationMenu as NavigationMenuPrimitive } from "@base-ui/react/navigation-menu";
import { Backdrop } from "@rlzee/ui/components/base/backdrop";
import { PopupArrow } from "@rlzee/ui/components/base/popup-arrow";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";

function NavigationMenuRoot<Value = any>({
  className,
  orientation = "horizontal",
  ...props
}: NavigationMenuPrimitive.Root.Props<Value>) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "group/navigation-menu relative flex w-max max-w-full items-center",
        "data-[orientation=vertical]:w-full data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuList({
  className,
  ...props
}: NavigationMenuPrimitive.List.Props) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn(
        "relative z-0 m-0 flex list-none items-center gap-1 p-0",
        "group-data-[orientation=vertical]/navigation-menu:flex-col group-data-[orientation=vertical]/navigation-menu:items-stretch group-data-[orientation=vertical]/navigation-menu:gap-0.5",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuItem({
  className,
  ...props
}: NavigationMenuPrimitive.Item.Props) {
  return (
    <NavigationMenuPrimitive.Item
      data-slot="navigation-menu-item"
      className={cn("relative", className)}
      {...props}
    />
  );
}

function NavigationMenuTrigger({
  className,
  ...props
}: NavigationMenuPrimitive.Trigger.Props) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(
        "group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center gap-1.5 rounded-md bg-transparent px-3 py-2 text-sm font-medium whitespace-nowrap text-foreground outline-none transition-colors select-none",
        "hover:bg-accent hover:text-accent-foreground",
        "focus-visible:state-focus-ring",
        "data-popup-open:bg-accent/70 data-popup-open:text-accent-foreground",
        "data-pressed:bg-accent data-pressed:text-accent-foreground",
        "data-disabled:state-disabled",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[orientation=vertical]/navigation-menu:h-auto group-data-[orientation=vertical]/navigation-menu:w-full group-data-[orientation=vertical]/navigation-menu:justify-between",
        className
      )}
      {...props}
    />
  );
}

type NavigationMenuIconProps = NavigationMenuPrimitive.Icon.Props & {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

function NavigationMenuIcon({
  children,
  className,
  icon: Icon = ChevronDown,
  ...props
}: NavigationMenuIconProps) {
  return (
    <NavigationMenuPrimitive.Icon
      data-slot="navigation-menu-icon"
      className={cn(
        "relative flex items-center justify-center transition-transform duration-200 data-popup-open:rotate-180 motion-reduce:transition-none",
        className
      )}
      {...props}
    >
      {children ?? <Icon className="size-3.5" aria-hidden="true" />}
    </NavigationMenuPrimitive.Icon>
  );
}

function NavigationMenuContent({
  className,
  ...props
}: NavigationMenuPrimitive.Content.Props) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        "h-full w-[calc(100vw-2.5rem)] p-2 sm:w-max sm:min-w-96",
        "transition-[opacity,transform,translate] duration-(--duration) ease-(--easing) motion-reduce:transition-none",
        "data-starting-style:opacity-0 data-ending-style:opacity-0",
        "data-starting-style:data-[activation-direction=left]:-translate-x-1/2",
        "data-starting-style:data-[activation-direction=right]:translate-x-1/2",
        "data-starting-style:data-[activation-direction=up]:-translate-y-1/2",
        "data-starting-style:data-[activation-direction=down]:translate-y-1/2",
        "data-ending-style:data-[activation-direction=left]:translate-x-1/2",
        "data-ending-style:data-[activation-direction=right]:-translate-x-1/2",
        "data-ending-style:data-[activation-direction=up]:translate-y-1/2",
        "data-ending-style:data-[activation-direction=down]:-translate-y-1/2",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuLink({
  className,
  ...props
}: NavigationMenuPrimitive.Link.Props) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        "inline-flex h-9 w-max items-center justify-center gap-2 rounded-md bg-transparent px-3 py-2 text-sm font-medium whitespace-nowrap text-foreground no-underline outline-none transition-colors select-none",
        "hover:bg-accent hover:text-accent-foreground",
        "focus-visible:state-focus-ring",
        "data-active:bg-accent/50 data-active:text-accent-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuPortal(props: NavigationMenuPrimitive.Portal.Props) {
  return (
    <NavigationMenuPrimitive.Portal
      data-slot="navigation-menu-portal"
      {...props}
    />
  );
}

function NavigationMenuBackdrop({
  className,
  blur,
  ...props
}: NavigationMenuPrimitive.Backdrop.Props & { blur?: boolean }) {
  return (
    <NavigationMenuPrimitive.Backdrop
      data-slot="navigation-menu-backdrop"
      render={(renderProps) => (
        <Backdrop
          {...renderProps}
          blur={blur}
          className={cn(renderProps.className, className)}
        />
      )}
      {...props}
    />
  );
}

function NavigationMenuPositioner({
  className,
  sideOffset = 10,
  collisionPadding = { top: 5, bottom: 5, left: 20, right: 20 },
  collisionAvoidance = { side: "none" },
  ...props
}: NavigationMenuPrimitive.Positioner.Props) {
  return (
    <NavigationMenuPrimitive.Positioner
      data-slot="navigation-menu-positioner"
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      collisionAvoidance={collisionAvoidance}
      className={cn(
        "z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) outline-none",
        "[--duration:0.2s] [--easing:cubic-bezier(0.22,1,0.36,1)]",
        "transition-[top,left,right,bottom] duration-(--duration) ease-(--easing) data-instant:transition-none motion-reduce:transition-none",
        "before:absolute before:content-['']",
        "data-[side=bottom]:before:inset-x-0 data-[side=bottom]:before:-top-2.5 data-[side=bottom]:before:h-2.5",
        "data-[side=top]:before:inset-x-0 data-[side=top]:before:-bottom-2.5 data-[side=top]:before:h-2.5",
        "data-[side=left]:before:inset-y-0 data-[side=left]:before:-right-2.5 data-[side=left]:before:w-2.5",
        "data-[side=right]:before:inset-y-0 data-[side=right]:before:-left-2.5 data-[side=right]:before:w-2.5",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuPopup({
  className,
  ...props
}: NavigationMenuPrimitive.Popup.Props) {
  return (
    <NavigationMenuPrimitive.Popup
      data-slot="navigation-menu-popup"
      className={cn(
        "relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) overflow-visible rounded-md border bg-popover text-popover-foreground shadow-md outline-none",
        "[--radius-md:clamp(0px,calc(var(--radius)_-_2px),16px)] [--radius-sm:clamp(0px,calc(var(--radius)_-_4px),12px)]",
        "transition-[opacity,transform,width,height,scale] duration-(--duration) ease-(--easing) motion-reduce:transition-none",
        "data-starting-style:scale-90 data-starting-style:opacity-0",
        "data-ending-style:scale-90 data-ending-style:opacity-0 data-ending-style:duration-150 data-ending-style:ease-[ease]",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuViewport({
  className,
  ...props
}: NavigationMenuPrimitive.Viewport.Props) {
  return (
    <NavigationMenuPrimitive.Viewport
      data-slot="navigation-menu-viewport"
      className={cn(
        "relative size-full overflow-hidden rounded-[inherit]",
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuArrow(props: NavigationMenuPrimitive.Arrow.Props) {
  return (
    <NavigationMenuPrimitive.Arrow
      data-slot="navigation-menu-arrow"
      render={<PopupArrow border={1} />}
      {...props}
    />
  );
}

const NavigationMenuExports = Object.assign(NavigationMenuRoot, {
  List: NavigationMenuList,
  Item: NavigationMenuItem,
  Trigger: NavigationMenuTrigger,
  Icon: NavigationMenuIcon,
  Content: NavigationMenuContent,
  Link: NavigationMenuLink,
  Portal: NavigationMenuPortal,
  Backdrop: NavigationMenuBackdrop,
  Positioner: NavigationMenuPositioner,
  Popup: NavigationMenuPopup,
  Viewport: NavigationMenuViewport,
  Arrow: NavigationMenuArrow,
});

export {
  NavigationMenuExports as NavigationMenu,
  NavigationMenuRoot,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuIcon,
  NavigationMenuContent,
  NavigationMenuLink,
  NavigationMenuPortal,
  NavigationMenuBackdrop,
  NavigationMenuPositioner,
  NavigationMenuPopup,
  NavigationMenuViewport,
  NavigationMenuArrow,
  type NavigationMenuIconProps,
};
