"use client";

import * as React from "react";
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { Backdrop } from "@rlzee/ui/components/base/backdrop";
import { cn } from "cn";

const AlertDialogCreateHandle: typeof AlertDialogPrimitive.createHandle =
  AlertDialogPrimitive.createHandle;

const AlertDialogRoot: typeof AlertDialogPrimitive.Root =
  AlertDialogPrimitive.Root;

function AlertDialogPortal(props: AlertDialogPrimitive.Portal.Props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  );
}

function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  );
}

function AlertDialogViewport({
  className,
  ...props
}: AlertDialogPrimitive.Viewport.Props) {
  return (
    <AlertDialogPrimitive.Viewport
      data-slot="alert-dialog-viewport"
      {...props}
      className={cn(
        "fixed inset-0 z-50 grid grid-rows-[1fr_auto_2fr] justify-items-center p-4",
        className
      )}
    />
  );
}

function AlertDialogBackdrop({
  className,
  blur,
  ...props
}: AlertDialogPrimitive.Backdrop.Props & { blur?: boolean }) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-backdrop"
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

function AlertDialogPopup({
  className,
  ...props
}: AlertDialogPrimitive.Popup.Props) {
  return (
    <AlertDialogPrimitive.Popup
      data-slot="alert-dialog-popup"
      className={cn(
        "bg-background relative row-start-2 grid w-full max-w-lg grid-cols-1 content-start rounded-lg border border-border/70 text-popover-foreground gap-x-0 gap-y-2 min-h-0 min-w-0 max-h-[calc(100vh-8rem)]",
        "has-[[data-slot=alert-dialog-media]]:grid-cols-[auto_1fr] has-[[data-slot=alert-dialog-media]]:*:data-[slot=alert-dialog-title]:pl-4 has-[[data-slot=alert-dialog-media]]:*:data-[slot=alert-dialog-description]:pl-4",
        "data-open:animate-in data-ending-style:animate-out data-ending-style:fade-out-0 data-open:fade-in-0 data-ending-style:zoom-out-95 data-open:zoom-in-95",
        className
      )}
      {...props}
    />
  );
}

type AlertDialogContentProps = AlertDialogPrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof AlertDialogBackdrop>;
  portalProps?: React.ComponentProps<typeof AlertDialogPortal>;
  viewportProps?: React.ComponentProps<typeof AlertDialogViewport>;
};

function AlertDialogContent({
  backdrop = true,
  backdropProps,
  portalProps,
  viewportProps,
  ...props
}: AlertDialogContentProps) {
  return (
    <AlertDialogPortal {...portalProps}>
      {backdrop && <AlertDialogBackdrop {...backdropProps} />}

      <AlertDialogViewport {...viewportProps}>
        <AlertDialogPopup {...props} />
      </AlertDialogViewport>
    </AlertDialogPortal>
  );
}

function AlertDialogTitle({
  className,
  ...props
}: AlertDialogPrimitive.Title.Props) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("ui-title col-start-[-2] px-6 pt-4", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: AlertDialogPrimitive.Description.Props) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("ui-description col-start-[-2] px-6 pb-1 -mt-1", className)}
      {...props}
    />
  );
}

function AlertDialogMedia({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-media"
      className={cn(
        "col-start-1 row-start-1 row-span-2 ml-6 mt-4 inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-accent *:[svg:not([class*='size-'])]:size-6",
        className
      )}
      {...props}
    />
  );
}

function AlertDialogActions({
  className,
  ...props
}: React.ComponentProps<"footer">) {
  return (
    <footer
      data-slot="alert-dialog-actions"
      className={cn(
        "col-span-full flex flex-col-reverse gap-2 sm:flex-row sm:justify-end px-6 pb-4",
        "bg-popover border-border/32 border-t pt-4 rounded-b-lg",
        className
      )}
      {...props}
    />
  );
}

function AlertDialogClose(props: AlertDialogPrimitive.Close.Props) {
  return (
    <AlertDialogPrimitive.Close data-slot="alert-dialog-close" {...props} />
  );
}

const AlertDialogExports = Object.assign(AlertDialogRoot, {
  Portal: AlertDialogPortal,
  Viewport: AlertDialogViewport,
  Backdrop: AlertDialogBackdrop,
  Trigger: AlertDialogTrigger,
  Popup: AlertDialogPopup,
  Content: AlertDialogContent,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Media: AlertDialogMedia,
  Close: AlertDialogClose,
  Actions: AlertDialogActions,
});

export {
  AlertDialogCreateHandle,
  AlertDialogExports as AlertDialog,
  AlertDialogPortal,
  AlertDialogViewport,
  AlertDialogBackdrop,
  AlertDialogTrigger,
  AlertDialogPopup,
  AlertDialogContent,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogClose,
  AlertDialogActions,
  type AlertDialogContentProps,
};
