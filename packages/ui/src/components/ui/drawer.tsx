"use client";

import * as React from "react";
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import { Backdrop } from "@rlzee/ui/components/base/backdrop";
import { XClose } from "@rlzee/ui/components/base/x-close";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";

type DrawerVariant = "default" | "bare" | "bare-bottom" | "bare-top";
type DrawerLayout = "inset" | "full";

type DrawerContextProps = {
  layout: DrawerLayout;
  variant: DrawerVariant;
  indent: boolean;
};

const DrawerContext = React.createContext<DrawerContextProps | undefined>(
  undefined
);

const useDrawer = (): DrawerContextProps => {
  const ctx = React.useContext(DrawerContext);
  if (!ctx) {
    throw new Error("useDrawer must be used within a Drawer provider");
  }
  return ctx;
};

const drawerPopupVariants = cva("", {
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "bg-background",
      bare: "bg-popover",
      "bare-bottom": "bg-background",
      "bare-top": "bg-background",
    },
  },
});

const drawerHeaderVariants = cva("", {
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "border-b border-border/50 pb-4 bg-popover",
      bare: "",
      "bare-bottom": "border-b border-border/50 pb-4 bg-popover",
      "bare-top": "",
    },
  },
});

const drawerFooterVariants = cva("", {
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "pt-4 border-t border-border/50 bg-popover",
      bare: "",
      "bare-bottom": "",
      "bare-top": "pt-4 border-t border-border/50 bg-popover",
    },
  },
});

const DrawerCreateHandle = DrawerPrimitive.createHandle;

function DrawerRoot({
  layout = "full",
  variant = "default",
  indent = false,
  swipeDirection = "right",
  ...props
}: DrawerPrimitive.Root.Props & {
  layout?: DrawerLayout;
  variant?: DrawerVariant;
  indent?: boolean;
}) {
  return (
    <DrawerContext.Provider value={{ layout, variant, indent }}>
      <DrawerPrimitive.Root swipeDirection={swipeDirection} {...props} />
    </DrawerContext.Provider>
  );
}

function DrawerIndent({ className, ...props }: DrawerPrimitive.Indent.Props) {
  return (
    <DrawerPrimitive.Indent
      data-slot="drawer-indent"
      className={cn(
        "[transition:transform_0.4s_cubic-bezier(0.32,0.72,0,1),border-radius_0.25s_cubic-bezier(0.32,0.72,0,1)] origin-[center_top] will-change-transform transform-[scale(1)_translateY(0)] duration-[calc(400ms*var(--indent-transition)),calc(250ms*var(--indent-transition))]",
        "data-active:transform-[scale(calc(0.98+(0.02*var(--indent-progress))))_translateY(calc(0.5rem*(1-var(--indent-progress))))] data-active:rounded-tl-(--indent-radius) data-active:rounded-tr-(--indent-radius)",
        "[--indent-progress:var(--drawer-swipe-progress)] [--indent-radius:calc(1rem*(1-var(--indent-progress)))] [--indent-transition:calc(1-clamp(0,calc(var(--drawer-swipe-progress)*100000),1))]",
        className
      )}
      {...props}
    />
  );
}

function DrawerIndentBackground({
  className,
  ...props
}: DrawerPrimitive.IndentBackground.Props) {
  return (
    <DrawerPrimitive.IndentBackground
      data-slot="drawer-indent-background"
      className={cn("absolute inset-0", className)}
      {...props}
    />
  );
}

function DrawerProvider(props: DrawerPrimitive.Provider.Props) {
  return <DrawerPrimitive.Provider data-slot="drawer-provider" {...props} />;
}

function DrawerTrigger(props: DrawerPrimitive.Trigger.Props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerSwipeArea({
  className,
  ...props
}: DrawerPrimitive.SwipeArea.Props) {
  return (
    <DrawerPrimitive.SwipeArea
      data-slot="drawer-swipe-area"
      className={cn(
        "absolute z-10 box-border",
        "data-[swipe-direction=right]:inset-y-0 data-[swipe-direction=right]:left-0 data-[swipe-direction=right]:w-10",
        "data-[swipe-direction=left]:inset-y-0 data-[swipe-direction=left]:right-0 data-[swipe-direction=left]:w-10",
        "data-[swipe-direction=down]:inset-x-0 data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:h-10",
        "data-[swipe-direction=up]:inset-x-0 data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:h-10",
        className
      )}
      {...props}
    />
  );
}

function DrawerPortal(props: DrawerPrimitive.Portal.Props) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerBackdrop({
  className,
  blur,
  ...props
}: DrawerPrimitive.Backdrop.Props & { blur?: boolean }) {
  const { indent } = useDrawer();

  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-backdrop"
      render={(renderProps) => (
        <Backdrop
          {...renderProps}
          blur={blur}
          className={cn(renderProps.className, indent && "absolute", className)}
        />
      )}
      {...props}
    />
  );
}

function DrawerViewport({
  className,
  ...props
}: DrawerPrimitive.Viewport.Props) {
  const { layout, indent } = useDrawer();

  return (
    <DrawerPrimitive.Viewport
      data-slot="drawer-viewport"
      data-layout={layout}
      data-indent={indent}
      className={cn(
        "fixed inset-0 z-50 grid data-[indent=true]:absolute",

        // position
        "data-[swipe-direction=down]:grid data-[swipe-direction=down]:grid-rows-[1fr_auto] data-[swipe-direction=down]:pt-12",
        "data-[swipe-direction=up]:grid data-[swipe-direction=up]:grid-rows-[auto_1fr] data-[swipe-direction=up]:pb-12",
        "data-[swipe-direction=left]:flex data-[swipe-direction=left]:justify-start",
        "data-[swipe-direction=right]:flex data-[swipe-direction=right]:justify-end",

        // inset
        "data-[layout=inset]:m-4 data-[layout=inset]:data-[swipe-direction=right]:mx-2",

        //nested
        "data-[layout=inset]:data-nested:m-5",
        className
      )}
      {...props}
    />
  );
}

function DrawerCloseButton(props: DrawerPrimitive.Close.Props) {
  return (
    <DrawerPrimitive.Close
      data-slot="drawer-close-button"
      render={<XClose />}
      {...props}
    />
  );
}

function DrawerPopup({ className, ...props }: DrawerPrimitive.Popup.Props) {
  const { layout, variant } = useDrawer();

  return (
    <DrawerPrimitive.Popup
      data-slot="drawer-popup"
      data-layout={layout}
      className={cn(
        drawerPopupVariants({ variant }),
        "group/drawer-popup relative flex max-h-full min-h-0 w-full min-w-0 flex-col not-dark:bg-clip-padding text-popover-foreground",

        // animation
        "will-change-transform duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] data-starting-style:opacity-0 data-ending-style:opacity-0",

        // swipe animation
        "transform-[translate(var(--drawer-swipe-movement-x,0px),var(--drawer-swipe-movement-y,0px))]",
        "data-swiping:transition-none",
        "data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
        "data-[swipe-direction=right]:data-starting-style:transform-[translateX(100%)] data-[swipe-direction=left]:data-starting-style:transform-[translateX(-100%)]",
        "data-[swipe-direction=right]:data-ending-style:transform-[translateX(100%)] data-[swipe-direction=left]:data-ending-style:transform-[translateX(-100%)]",
        "data-[swipe-direction=up]:data-starting-style:transform-[translateY(-100%)] data-[swipe-direction=down]:data-starting-style:transform-[translateY(100%)]",
        "data-[swipe-direction=up]:data-ending-style:transform-[translateY(-100%)] data-[swipe-direction=down]:data-ending-style:transform-[translateY(100%)]",

        // nested
        "data-[layout=inset]:data-nested-drawer-open:data-[swipe-direction=right]:translate-x-[calc(1rem*var(--nested-drawers))] data-[layout=inset]:data-nested-drawer-open:data-[swipe-direction=left]:-translate-x-[calc(1rem*var(--nested-drawers))] data-[swipe-direction=left]:data-[layout=inset]:scale-[calc(1-0.05*var(--nested-drawers))] data-[swipe-direction=right]:data-[layout=inset]:scale-[calc(1-0.05*var(--nested-drawers))]",
        "data-[layout=inset]:data-nested-drawer-open:data-[swipe-direction=down]:translate-y-[calc(0.5rem*var(--nested-drawers))] data-[layout=inset]:data-nested-drawer-open:data-[swipe-direction=up]:-translate-y-[calc(0.5rem*var(--nested-drawers))] data-[swipe-direction=down]:data-[layout=inset]:scale-[calc(1-0.01*var(--nested-drawers))] data-[swipe-direction=up]:data-[layout=inset]:scale-[calc(1-0.01*var(--nested-drawers))]",

        // position
        "data-[swipe-direction=down]:mt-auto data-[swipe-direction=down]:border-t data-[swipe-direction=down]:data-ending-style:translate-y-8 data-[swipe-direction=down]:data-starting-style:translate-y-8",
        "data-[swipe-direction=up]:mb-auto data-[swipe-direction=up]:data-ending-style:-translate-y-8 data-[swipe-direction=up]:data-starting-style:-translate-y-8 data-[swipe-direction=up]:border-b",
        "data-[swipe-direction=left]:data-ending-style:-translate-x-8 data-[swipe-direction=left]:data-starting-style:-translate-x-8 data-[swipe-direction=left]:w-full data-[swipe-direction=left]:max-w-md data-[swipe-direction=left]:border-e",
        "data-[swipe-direction=right]:ml-auto data-[swipe-direction=right]:w-full data-[swipe-direction=right]:max-w-md data-[swipe-direction=right]:border-s data-[swipe-direction=right]:data-ending-style:translate-x-8 data-[swipe-direction=right]:data-starting-style:translate-x-8",

        // inset
        "data-[layout=inset]:rounded-lg data-[layout=inset]:border",
        className
      )}
      {...props}
    />
  );
}

type DrawerPanelProps = DrawerPrimitive.Popup.Props & {
  backdrop?: boolean;
  showCloseButton?: boolean;
  portalProps?: React.ComponentProps<typeof DrawerPortal>;
  backdropProps?: React.ComponentProps<typeof DrawerBackdrop>;
  viewportProps?: React.ComponentProps<typeof DrawerViewport>;
  closeButtonProps?: React.ComponentProps<typeof DrawerCloseButton>;
};

function DrawerPanel({
  backdrop = true,
  showCloseButton = true,
  portalProps,
  backdropProps,
  viewportProps,
  closeButtonProps,
  children,
  ...props
}: DrawerPanelProps) {
  return (
    <DrawerPortal {...portalProps}>
      {backdrop && <DrawerBackdrop {...backdropProps} />}
      <DrawerViewport {...viewportProps}>
        <DrawerPopup {...props}>
          {children}
          {showCloseButton && <DrawerCloseButton {...closeButtonProps} />}
        </DrawerPopup>
      </DrawerViewport>
    </DrawerPortal>
  );
}

const DrawerHeader = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) => {
  const { layout, variant } = useDrawer();

  const defaultProps = {
    "data-slot": "drawer-header",
    className: cn(
      "flex flex-col text-left gap-0.5 pt-4 px-6",
      drawerHeaderVariants({ variant }),
      layout === "inset" ? "rounded-t-lg" : "",
      className
    ),
  };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render: render,
  });
};

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn("ui-title", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: DrawerPrimitive.Description.Props) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn("ui-description", className)}
      {...props}
    />
  );
}

type DrawerBodyProps = useRender.ComponentProps<"div"> & {
  scrollArea?: boolean;
  scrollFade?: React.ComponentProps<typeof ScrollArea>["scrollFade"];
  scrollClassName?: React.ComponentProps<typeof ScrollArea>["className"];
};

function DrawerBody({
  scrollArea = true,
  scrollClassName,
  scrollFade = true,
  className,
  render,
  ...props
}: DrawerBodyProps) {
  const defaultProps = {
    "data-slot": "drawer-body",
    className: cn("flex flex-col gap-6 px-6 py-6 h-full", className),
  };

  const body = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  });

  if (!scrollArea) return body;

  return (
    <ScrollArea scrollFade={scrollFade} className={scrollClassName}>
      {body}
    </ScrollArea>
  );
}

function DrawerFooter({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  const { layout, variant } = useDrawer();

  const defaultProps = {
    "data-slot": "drawer-footer",
    className: cn(
      "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end px-6 pb-4",
      drawerFooterVariants({ variant }),
      layout === "inset" ? "rounded-b-lg" : "",
      className
    ),
  };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render: render,
  });
}

function DrawerClose(props: DrawerPrimitive.Close.Props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerContent(props: DrawerPrimitive.Content.Props) {
  return <DrawerPrimitive.Content data-slot="drawer-content" {...props} />;
}

const DrawerExports = Object.assign(DrawerRoot, {
  Provider: DrawerProvider,
  IndentBackground: DrawerIndentBackground,
  Indent: DrawerIndent,
  Portal: DrawerPortal,
  Trigger: DrawerTrigger,
  SwipeArea: DrawerSwipeArea,
  Header: DrawerHeader,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Close: DrawerClose,
  Popup: DrawerPopup,
  Panel: DrawerPanel,
  CloseButton: DrawerCloseButton,
  Viewport: DrawerViewport,
  Backdrop: DrawerBackdrop,
  Content: DrawerContent,
});

export {
  DrawerCreateHandle,
  DrawerExports as Drawer,
  DrawerProvider,
  DrawerIndentBackground,
  DrawerIndent,
  DrawerPortal,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
  DrawerClose,
  DrawerViewport,
  DrawerBackdrop,
  DrawerPopup,
  DrawerPanel,
  DrawerCloseButton,
  DrawerTrigger,
  DrawerSwipeArea,
  DrawerContent,
  useDrawer,
  drawerPopupVariants,
  drawerHeaderVariants,
  drawerFooterVariants,
  type DrawerVariant,
  type DrawerLayout,
  type DrawerContextProps,
  type DrawerPanelProps,
  type DrawerBodyProps,
};
