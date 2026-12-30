"use client";

import type * as React from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { PopupArrow } from "@rlzee/ui/components/base/popup-arrow";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const tooltipPopupVariants = cva(
  [
    "group flex flex-col rounded-md px-2 py-1 text-sm shadow-md",
    "origin-(--transform-origin)",
    "transition-[transform,scale,opacity]",
    "data-ending-style:opacity-0 data-ending-style:scale-90",
    "data-starting-style:opacity-0 data-starting-style:scale-90",
    "data-instant:transition-none motion-reduce:transition-none",
  ],
  {
    variants: {
      variant: {
        primary: "bg-foreground text-background",
        outline: "bg-popover outline-border outline text-popover-foreground",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  }
);

const TooltipCreateHandle: typeof TooltipPrimitive.createHandle =
  TooltipPrimitive.createHandle;

function TooltipProvider({
  delay = 0,
  closeDelay = 500,
  timeout = 0,
  ...props
}: TooltipPrimitive.Provider.Props) {
  return (
    <TooltipPrimitive.Provider
      delay={delay}
      closeDelay={closeDelay}
      timeout={timeout}
      {...props}
    />
  );
}

const TooltipRoot: typeof TooltipPrimitive.Root = TooltipPrimitive.Root;

function TooltipTrigger(props: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipPortal(props: TooltipPrimitive.Portal.Props) {
  return <TooltipPrimitive.Portal data-slot="tooltip-portal" {...props} />;
}

function TooltipPositioner({
  className,
  ...props
}: TooltipPrimitive.Positioner.Props) {
  return (
    <TooltipPrimitive.Positioner
      data-slot="tooltip-positioner"
      className={cn("z-60", className)}
      {...props}
    />
  );
}

type TooltipPopupProps = TooltipPrimitive.Popup.Props &
  VariantProps<typeof tooltipPopupVariants>;

function TooltipPopup({
  className,
  variant = "primary",
  ...props
}: TooltipPopupProps) {
  return (
    <TooltipPrimitive.Popup
      data-slot="tooltip-popup"
      data-variant={variant}
      className={cn(tooltipPopupVariants({ variant }), className)}
      {...props}
    />
  );
}

type TooltipContentProps = TooltipPopupProps & {
  portalProps?: React.ComponentProps<typeof TooltipPortal>;
  positionerProps?: React.ComponentProps<typeof TooltipPositioner>;
};

function TooltipContent({
  portalProps,
  positionerProps,
  ...props
}: TooltipContentProps) {
  return (
    <TooltipPortal {...portalProps}>
      <TooltipPositioner sideOffset={10} {...positionerProps}>
        <TooltipPopup {...props} />
      </TooltipPositioner>
    </TooltipPortal>
  );
}

function TooltipArrow(props: TooltipPrimitive.Arrow.Props) {
  return (
    <TooltipPrimitive.Arrow
      data-slot="tooltip-arrow"
      render={
        <PopupArrow
          border={1}
          bgClassName="fill-foreground group-data-[variant=outline]:fill-popover"
          borderClassName="fill-none group-data-[variant=outline]:fill-border"
        />
      }
      {...props}
    />
  );
}

type TooltipProps = TooltipPrimitive.Root.Props & {
  arrow?: boolean;
  arrowProps?: React.ComponentProps<typeof TooltipArrow>;
  children?: React.ReactNode;
  popupContent: React.ReactNode;
  popupProps?: TooltipContentProps;
  triggerRender?: TooltipPrimitive.Trigger.Props["render"];
  triggerProps?: Omit<TooltipPrimitive.Trigger.Props, "render" | "children">;
  delay?: TooltipPrimitive.Trigger.Props["delay"];
  closeDelay?: TooltipPrimitive.Trigger.Props["closeDelay"];
};

function Tooltip({
  children: childrenTrigger,
  triggerRender,
  triggerProps,
  delay,
  closeDelay,
  popupContent,
  popupProps,
  arrow = true,
  arrowProps,
  ...props
}: TooltipProps) {
  return (
    <TooltipRoot {...props}>
      <TooltipTrigger
        delay={delay}
        closeDelay={closeDelay}
        {...triggerProps}
        render={triggerRender}
      >
        {childrenTrigger}
      </TooltipTrigger>

      <TooltipContent {...popupProps}>
        {arrow && <TooltipArrow {...arrowProps} />}
        {popupContent}
      </TooltipContent>
    </TooltipRoot>
  );
}

const TooltipExports = Object.assign(Tooltip, {
  Root: TooltipRoot,
  Provider: TooltipProvider,
  Trigger: TooltipTrigger,
  Portal: TooltipPortal,
  Positioner: TooltipPositioner,
  Popup: TooltipPopup,
  Content: TooltipContent,
  Arrow: TooltipArrow,
});

export {
  TooltipExports as Tooltip,
  TooltipCreateHandle,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
  TooltipPortal,
  TooltipPositioner,
  TooltipPopup,
  TooltipContent,
  TooltipArrow,
  tooltipPopupVariants,
  type TooltipProps,
  type TooltipPopupProps,
  type TooltipContentProps,
};
