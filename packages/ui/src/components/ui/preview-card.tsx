"use client";

import type * as React from "react";
import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card";
import { PopupArrow } from "@rlzee/ui/components/base/popup-arrow";
import { cn } from "cn";

const PreviewCardCreateHandle = PreviewCardPrimitive.createHandle;

const PreviewCardRoot: typeof PreviewCardPrimitive.Root =
  PreviewCardPrimitive.Root;

function PreviewCardTrigger(props: PreviewCardPrimitive.Trigger.Props) {
  return (
    <PreviewCardPrimitive.Trigger data-slot="preview-card-trigger" {...props} />
  );
}

function PreviewCardPortal(props: PreviewCardPrimitive.Portal.Props) {
  return (
    <PreviewCardPrimitive.Portal data-slot="preview-card-portal" {...props} />
  );
}

function PreviewCardBackdrop({
  className,
  ...props
}: PreviewCardPrimitive.Backdrop.Props) {
  return (
    <PreviewCardPrimitive.Backdrop
      data-slot="preview-card-backdrop"
      className={cn("fixed inset-0", className)}
      {...props}
    />
  );
}

function PreviewCardPositioner(props: PreviewCardPrimitive.Positioner.Props) {
  return (
    <PreviewCardPrimitive.Positioner
      data-slot="preview-card-positioner"
      {...props}
    />
  );
}

function PreviewCardPopup({
  className,
  ...props
}: PreviewCardPrimitive.Popup.Props) {
  return (
    <PreviewCardPrimitive.Popup
      data-slot="preview-card-popup"
      className={cn(
        "flex w-60 origin-(--transform-origin) flex-col gap-2 rounded-lg bg-popover text-popover-foreground p-2 shadow-md outline-1 outline-border transition-[transform,scale,opacity] dark:shadow-none dark:-outline-offset-1",
        "data-ending-style:scale-90 data-ending-style:opacity-0 data-starting-style:scale-90 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  );
}

type PreviewCardContentProps = PreviewCardPrimitive.Popup.Props & {
  backdrop?: boolean;
  backdropProps?: React.ComponentProps<typeof PreviewCardBackdrop>;
  portalProps?: React.ComponentProps<typeof PreviewCardPortal>;
  positionerProps?: React.ComponentProps<typeof PreviewCardPositioner>;
};

function PreviewCardContent({
  backdrop = false,
  backdropProps,
  portalProps,
  positionerProps,
  ...props
}: PreviewCardContentProps) {
  return (
    <PreviewCardPortal {...portalProps}>
      {backdrop && <PreviewCardBackdrop {...backdropProps} />}

      <PreviewCardPositioner sideOffset={6} {...positionerProps}>
        <PreviewCardPopup {...props} />
      </PreviewCardPositioner>
    </PreviewCardPortal>
  );
}

function PreviewCardArrow(props: PreviewCardPrimitive.Arrow.Props) {
  return (
    <PreviewCardPrimitive.Arrow
      data-slot="preview-card-arrow"
      render={<PopupArrow border={2} />}
      {...props}
    />
  );
}

const PreviewCardExports = Object.assign(PreviewCardRoot, {
  Trigger: PreviewCardTrigger,
  Portal: PreviewCardPortal,
  Backdrop: PreviewCardBackdrop,
  Positioner: PreviewCardPositioner,
  Popup: PreviewCardPopup,
  Content: PreviewCardContent,
  Arrow: PreviewCardArrow,
});

export {
  PreviewCardExports as PreviewCard,
  PreviewCardTrigger,
  PreviewCardPortal,
  PreviewCardBackdrop,
  PreviewCardPositioner,
  PreviewCardPopup,
  PreviewCardContent,
  PreviewCardArrow,
  PreviewCardCreateHandle,
  type PreviewCardContentProps,
};
