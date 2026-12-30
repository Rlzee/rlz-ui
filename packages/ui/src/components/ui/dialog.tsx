"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { Backdrop } from "@rlzee/ui/components/base/backdrop";
import { XClose } from "@rlzee/ui/components/base/x-close";
import { cva } from "class-variance-authority";
import { cn } from "cn";

type DialogVariant = "default" | "bare" | "bare-bottom" | "bare-top";
const DialogVariantContext = React.createContext<DialogVariant>("default");
const useDialogVariant = () => React.useContext(DialogVariantContext);

const dialogPopupVariants = cva(
  [
    "relative row-start-2 flex max-h-full min-h-0 w-full min-w-0 origin-center max-w-lg flex-col rounded-lg border not-dark:bg-clip-padding text-popover-foreground transition-[scale,opacity,translate] duration-200",
    "-translate-y-[calc(1.5rem*var(--nested-dialogs))] scale-[calc(1-0.1*var(--nested-dialogs))] data-nested:data-ending-style:translate-y-8 data-nested:data-starting-style:translate-y-8 data-nested-dialog-open:origin-top",
    "data-open:animate-in data-ending-style:animate-out data-ending-style:fade-out-0 data-open:fade-in-0 data-ending-style:zoom-out-95 data-open:zoom-in-95 data-ending-style:scale-95 data-starting-style:scale-95",
  ],
  {
    defaultVariants: { variant: "default" },
    variants: {
      variant: {
        default: "bg-background",
        bare: "bg-popover",
        "bare-bottom": "bg-background",
        "bare-top": "bg-background",
      },
    },
  }
);

const dialogHeaderVariants = cva("flex flex-col text-left gap-0.5 pt-4 px-6", {
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "border-b border-border/50 pb-4 bg-popover rounded-t-lg",
      bare: "",
      "bare-bottom": "border-b border-border/50 pb-4 bg-popover rounded-t-lg",
      "bare-top": "",
    },
  },
});

const dialogFooterVariants = cva(
  "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end px-6 pb-4",
  {
    defaultVariants: { variant: "default" },
    variants: {
      variant: {
        default: "pt-4 border-t border-border/50 bg-popover rounded-b-lg",
        bare: "",
        "bare-bottom": "",
        "bare-top": "pt-4 border-t border-border/50 bg-popover rounded-b-lg",
      },
    },
  }
);

const DialogCreateHandle = DialogPrimitive.createHandle;

function DialogRoot({
  variant = "default",
  ...props
}: DialogPrimitive.Root.Props & { variant?: DialogVariant }) {
  return (
    <DialogVariantContext.Provider value={variant}>
      <DialogPrimitive.Root {...props} />
    </DialogVariantContext.Provider>
  );
}

function DialogPortal(props: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogTrigger(props: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogViewport({
  className,
  ...props
}: DialogPrimitive.Viewport.Props) {
  return (
    <DialogPrimitive.Viewport
      data-slot="dialog-viewport"
      className={cn(
        "fixed inset-0 z-50 grid grid-rows-[1fr_auto_2fr] justify-items-center p-4",
        className
      )}
      {...props}
    />
  );
}

function DialogBackdrop({
  className,
  blur,
  ...props
}: DialogPrimitive.Backdrop.Props & { blur?: boolean }) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-backdrop"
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

function DialogCloseButton(props: DialogPrimitive.Close.Props) {
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close-button"
      render={<XClose />}
      {...props}
    />
  );
}

function DialogPopup({ className, ...props }: DialogPrimitive.Popup.Props) {
  const variant = useDialogVariant();

  return (
    <DialogPrimitive.Popup
      data-slot="dialog-popup"
      className={cn(dialogPopupVariants({ variant }), className)}
      {...props}
    />
  );
}

type DialogContentProps = DialogPrimitive.Popup.Props & {
  backdrop?: boolean;
  showCloseButton?: boolean;
  backdropProps?: React.ComponentProps<typeof DialogBackdrop>;
  portalProps?: React.ComponentProps<typeof DialogPortal>;
  viewportProps?: React.ComponentProps<typeof DialogViewport>;
  closeButtonProps?: React.ComponentProps<typeof DialogCloseButton>;
};

function DialogContent({
  backdrop = true,
  showCloseButton = true,
  backdropProps,
  portalProps,
  viewportProps,
  closeButtonProps,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPortal {...portalProps}>
      {backdrop && <DialogBackdrop {...backdropProps} />}

      <DialogViewport {...viewportProps}>
        <DialogPopup {...props}>
          {children}
          {showCloseButton && <DialogCloseButton {...closeButtonProps} />}
        </DialogPopup>
      </DialogViewport>
    </DialogPortal>
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("ui-title", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("ui-description", className)}
      {...props}
    />
  );
}

type DialogBodyProps = useRender.ComponentProps<"div"> & {
  scrollArea?: boolean;
  scrollFade?: React.ComponentProps<typeof ScrollArea>["scrollFade"];
  scrollClassName?: React.ComponentProps<typeof ScrollArea>["className"];
};

function DialogBody({
  scrollArea = true,
  scrollClassName,
  scrollFade = true,
  className,
  render,
  ...props
}: DialogBodyProps) {
  const defaultProps = {
    "data-slot": "dialog-body",
    className: cn("flex flex-col gap-6 px-6 py-6", className),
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

function DialogFooter({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) {
  const variant = useDialogVariant();

  const defaultProps = {
    "data-slot": "dialog-footer",
    className: cn(dialogFooterVariants({ variant }), className),
  };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  });
}

function DialogClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

const DialogHeader = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) => {
  const variant = useDialogVariant();

  const defaultProps = {
    "data-slot": "dialog-header",
    className: cn(dialogHeaderVariants({ variant }), className),
  };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  });
};

const DialogExports = Object.assign(DialogRoot, {
  Portal: DialogPortal,
  Trigger: DialogTrigger,
  Popup: DialogPopup,
  Content: DialogContent,
  Title: DialogTitle,
  Description: DialogDescription,
  Footer: DialogFooter,
  Close: DialogClose,
  CloseButton: DialogCloseButton,
  Header: DialogHeader,
  Body: DialogBody,
  Viewport: DialogViewport,
  Backdrop: DialogBackdrop,
});

export {
  DialogCreateHandle,
  DialogExports as Dialog,
  dialogFooterVariants,
  dialogHeaderVariants,
  dialogPopupVariants,
  DialogTrigger,
  DialogPortal,
  DialogPopup,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogHeader,
  DialogBody,
  DialogViewport,
  DialogBackdrop,
  useDialogVariant,
  DialogContent,
  DialogCloseButton,
  type DialogVariant,
  type DialogContentProps,
  type DialogBodyProps,
};
