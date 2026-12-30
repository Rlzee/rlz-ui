"use client";

import type * as React from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { PopupArrow } from "@rlzee/ui/components/base/popup-arrow";
import { cn } from "cn";

const PopoverCreateHandle = PopoverPrimitive.createHandle;

const PopoverRoot: typeof PopoverPrimitive.Root = PopoverPrimitive.Root;

function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverPortal(props: PopoverPrimitive.Portal.Props) {
  return <PopoverPrimitive.Portal data-slot="popover-portal" {...props} />;
}

function PopoverBackdrop({
  className,
  ...props
}: PopoverPrimitive.Backdrop.Props) {
  return (
    <PopoverPrimitive.Backdrop
      data-slot="popover-backdrop"
      className={cn("fixed inset-0", className)}
      {...props}
    />
  );
}

function PopoverPositioner(props: PopoverPrimitive.Positioner.Props) {
  return (
    <PopoverPrimitive.Positioner data-slot="popover-positioner" {...props} />
  );
}

function PopoverPopup({ className, ...props }: PopoverPrimitive.Popup.Props) {
  return (
    <PopoverPrimitive.Popup
      data-slot="popover-popup"
      className={cn(
        "h-(--popup-height,auto) w-(--popup-width,auto) origin-(--transform-origin) rounded-md bg-popover text-popover-foreground px-3 py-4 shadow-md border",
        "[--radius-md:clamp(0px,calc(var(--radius)_-_2px),16px)] [--radius-sm:clamp(0px,calc(var(--radius)_-_4px),12px)]",
        "data-open:animate-in data-ending-style:animate-out data-ending-style:fade-out-0 data-open:fade-in-0 data-ending-style:zoom-out-95 data-open:zoom-in-95",
        "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=inline-end]:slide-in-from-left-2",
        className
      )}
      {...props}
    />
  );
}

type PopoverContentProps = PopoverPrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof PopoverBackdrop>;
  portalProps?: React.ComponentProps<typeof PopoverPortal>;
  positionerProps?: React.ComponentProps<typeof PopoverPositioner>;
};

function PopoverContent({
  backdrop = false,
  backdropProps,
  portalProps,
  positionerProps,
  ...props
}: PopoverContentProps) {
  return (
    <PopoverPortal {...portalProps}>
      {backdrop && <PopoverBackdrop {...backdropProps} />}

      <PopoverPositioner sideOffset={6} {...positionerProps}>
        <PopoverPopup {...props} />
      </PopoverPositioner>
    </PopoverPortal>
  );
}

function PopoverArrow(props: PopoverPrimitive.Arrow.Props) {
  return (
    <PopoverPrimitive.Arrow
      data-slot="popover-arrow"
      render={<PopupArrow border={2} />}
      {...props}
    />
  );
}

function PopoverHeader({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  const defaultProps = {
    "data-slot": "popover-header",
    className: cn("flex flex-col gap-0.5", className),
  };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  });
}

function PopoverViewport(props: PopoverPrimitive.Viewport.Props) {
  return <PopoverPrimitive.Viewport data-slot="popover-viewport" {...props} />;
}

function PopoverTitle({ className, ...props }: PopoverPrimitive.Title.Props) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn("ui-title", className)}
      {...props}
    />
  );
}

function PopoverDescription({
  className,
  ...props
}: PopoverPrimitive.Description.Props) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={cn("ui-description", className)}
      {...props}
    />
  );
}

function PopoverClose(props: PopoverPrimitive.Close.Props) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}

const PopoverExports = Object.assign(PopoverRoot, {
  Trigger: PopoverTrigger,
  Portal: PopoverPortal,
  Backdrop: PopoverBackdrop,
  Positioner: PopoverPositioner,
  Popup: PopoverPopup,
  Content: PopoverContent,
  Arrow: PopoverArrow,
  Viewport: PopoverViewport,
  Header: PopoverHeader,
  Title: PopoverTitle,
  Description: PopoverDescription,
  Close: PopoverClose,
});

export {
  PopoverExports as Popover,
  PopoverTrigger,
  PopoverPortal,
  PopoverBackdrop,
  PopoverPositioner,
  PopoverPopup,
  PopoverContent,
  PopoverArrow,
  PopoverViewport,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
  PopoverClose,
  PopoverCreateHandle,
  type PopoverContentProps,
};
