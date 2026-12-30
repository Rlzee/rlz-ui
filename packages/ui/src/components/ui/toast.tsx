"use client";

import type * as React from "react";
import { Toast } from "@base-ui/react/toast";
import type { ToastManagerAddOptions } from "@base-ui/react/toast";
import { cn } from "cn";
import { buttonVariants } from "@rlzee/ui/components/ui/button";
import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";

type ToastType =
  | "default"
  | "success"
  | "error"
  | "loading"
  | "warning"
  | "info";

const toastIcons: Record<
  ToastType,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
> = {
  default: Info,
  success: CircleCheck,
  error: CircleAlert,
  loading: LoaderCircle,
  warning: TriangleAlert,
  info: Info,
};

type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

type ToastData = { position?: ToastPosition; tooltipStyle?: boolean };

type PositionedToastAddOptions = ToastManagerAddOptions<ToastData> & {
  position?: ToastPosition;
};

type PositionedToastManager = ReturnType<typeof Toast.createToastManager> & {
  add: (options: PositionedToastAddOptions) => string;
};

const stackedToastManager =
  Toast.createToastManager() as PositionedToastManager;
const anchoredToastManager = Toast.createToastManager();

type ToastRootProps = Toast.Root.Props & { baseClassName?: string };

function ToastRoot({ baseClassName, className, ...props }: ToastRootProps) {
  return (
    <Toast.Root
      data-slot="toast"
      className={cn(baseClassName, className)}
      {...props}
    />
  );
}

const ToastProvider = Toast.Provider;

function ToastPortal(props: Toast.Portal.Props) {
  return <Toast.Portal data-slot="toast-portal" {...props} />;
}

function ToastViewport(props: Toast.Viewport.Props) {
  return <Toast.Viewport data-slot="toast-viewport" {...props} />;
}

function ToastPositioner(props: Toast.Positioner.Props) {
  return <Toast.Positioner data-slot="toast-positioner" {...props} />;
}

function ToastContent({ className, ...props }: Toast.Content.Props) {
  return (
    <Toast.Content
      data-slot="toast-content"
      className={cn("pointer-events-auto", className)}
      {...props}
    />
  );
}

function ToastTitle({ className, ...props }: Toast.Title.Props) {
  return (
    <Toast.Title
      data-slot="toast-title"
      className={cn("font-heading font-medium", className)}
      {...props}
    />
  );
}

function ToastDescription({ className, ...props }: Toast.Description.Props) {
  return (
    <Toast.Description
      data-slot="toast-description"
      className={cn("text-muted-foreground", className)}
      {...props}
    />
  );
}

function ToastAction({ className, ...props }: Toast.Action.Props) {
  return (
    <Toast.Action
      data-slot="toast-action"
      className={cn(buttonVariants({ size: "xs" }), className)}
      {...props}
    />
  );
}

function ToastClose(props: Toast.Close.Props) {
  return <Toast.Close data-slot="toast-close" {...props} />;
}

function ToastIcon({
  type,
  className,
  ...props
}: React.ComponentProps<"div"> & { type?: string }) {
  const Icon =
    type && Object.prototype.hasOwnProperty.call(toastIcons, type)
      ? toastIcons[type as ToastType]
      : null;
  if (!Icon) return null;
  return (
    <div
      data-slot="toast-icon"
      aria-hidden="true"
      className={cn(
        "shrink-0 [&>svg]:size-4 [&_svg]:pointer-events-none",
        className
      )}
      {...props}
    >
      <Icon className="in-data-[type=loading]:animate-spin motion-reduce:animate-none in-data-[type=error]:text-destructive in-data-[type=info]:text-info in-data-[type=success]:text-success in-data-[type=warning]:text-warning in-data-[type=loading]:opacity-80" />
    </div>
  );
}

function ToastMessage({
  toast,
  anchored = false,
}: {
  toast: Toast.Root.Props["toast"];
  anchored?: boolean;
}) {
  return (
    <ToastContent
      className={cn(
        "flex items-center justify-between overflow-hidden px-3.5 py-3 text-sm",
        anchored
          ? "gap-1.5"
          : "gap-0.5 transition-opacity duration-250 data-behind:pointer-events-none data-behind:opacity-0 data-expanded:opacity-100 motion-reduce:transition-none"
      )}
    >
      <div className="flex min-w-0 gap-2">
        <ToastIcon
          type={toast.type}
          className={anchored ? "[&>svg]:h-lh" : undefined}
        />
        <div
          className={cn(
            "flex min-w-0 flex-col wrap-break-word",
            anchored && "gap-0.5"
          )}
        >
          <ToastTitle />
          <ToastDescription />
        </div>
      </div>
      {toast.actionProps && (
        <ToastAction className="shrink-0">
          {toast.actionProps.children}
        </ToastAction>
      )}
    </ToastContent>
  );
}

type ToasterProps = Omit<
  React.ComponentProps<typeof ToastProvider>,
  "toastManager"
> & {
  variant?: "stacked" | "anchored";
  defaultPosition?: ToastPosition;
  /** Reserved for future appearances. */
  appearance?: "default";
};

function Toaster({
  variant = "stacked",
  defaultPosition = "bottom-right",
  appearance: _appearance,
  children,
  ...providerProps
}: React.PropsWithChildren<ToasterProps>) {
  const manager =
    variant === "anchored" ? anchoredToastManager : stackedToastManager;

  return (
    <ToastProvider {...providerProps} toastManager={manager}>
      {children}
      {variant === "anchored" ? (
        <AnchoredToasts />
      ) : (
        <StackedToasts defaultPosition={defaultPosition} />
      )}
    </ToastProvider>
  );
}

function StackedToasts({
  defaultPosition = "bottom-right",
}: {
  defaultPosition?: ToastPosition;
}) {
  const { toasts } = Toast.useToastManager();
  const groupedToasts = toasts.reduce<Map<ToastPosition, typeof toasts>>(
    (acc, toast) => {
      const toastPosition = ((toast.data as ToastData | undefined)?.position ??
        (toast as { position?: ToastPosition }).position ??
        defaultPosition ??
        "bottom-right") as ToastPosition;
      const group = acc.get(toastPosition) ?? [];
      acc.set(toastPosition, [...group, toast]);
      return acc;
    },
    new Map()
  );

  return (
    <>
      {Array.from(groupedToasts.entries()).map(
        ([toastPosition, groupedToastsForPosition]) => {
          const isTop = toastPosition.startsWith("top");

          return (
            <ToastPortal data-slot="toast-portal" key={toastPosition}>
              <ToastViewport
                className={cn(
                  "fixed z-50 mx-auto flex w-[calc(100%-var(--toast-inset)*2)] max-w-90 [--toast-inset:--spacing(4)] sm:[--toast-inset:--spacing(8)]",
                  // Vertical positioning
                  "data-[position*=top]:top-(--toast-inset)",
                  "data-[position*=bottom]:bottom-(--toast-inset)",
                  // Horizontal positioning
                  "data-[position*=left]:left-(--toast-inset)",
                  "data-[position*=right]:right-(--toast-inset)",
                  "data-[position*=center]:-translate-x-1/2 data-[position*=center]:left-1/2"
                )}
                data-position={toastPosition}
                data-slot="toast-viewport"
              >
                {groupedToastsForPosition.map((toast) => {
                  return (
                    <ToastRoot
                      baseClassName={cn(
                        "absolute z-[calc(9999-var(--toast-index))] h-(--toast-calc-height) w-full select-none rounded-lg border bg-popover not-dark:bg-clip-padding text-popover-foreground shadow-xs [transition:transform_.5s_cubic-bezier(.22,1,.36,1),opacity_.5s,height_.15s] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] before:shadow-[0_1px_--theme(--color-black/6%)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
                        // Base positioning using data-position
                        "data-[position*=right]:right-0 data-[position*=right]:left-auto",
                        "data-[position*=left]:right-auto data-[position*=left]:left-0",
                        "data-[position*=center]:right-0 data-[position*=center]:left-0",
                        "data-[position*=top]:top-0 data-[position*=top]:bottom-auto data-[position*=top]:origin-top",
                        "data-[position*=bottom]:top-auto data-[position*=bottom]:bottom-0 data-[position*=bottom]:origin-bottom",
                        // Gap fill for hover
                        "after:absolute after:left-0 after:h-[calc(var(--toast-gap)+1px)] after:w-full",
                        "data-[position*=top]:after:top-full",
                        "data-[position*=bottom]:after:bottom-full",
                        // Define some variables
                        "[--toast-calc-height:var(--toast-frontmost-height,var(--toast-height))] [--toast-gap:--spacing(3)] [--toast-peek:--spacing(3)] [--toast-scale:calc(max(0,1-(var(--toast-index)*.1)))] [--toast-shrink:calc(1-var(--toast-scale))]",
                        // Define offset-y variable
                        "data-[position*=top]:[--toast-calc-offset-y:calc(var(--toast-offset-y)+var(--toast-index)*var(--toast-gap)+var(--toast-swipe-movement-y))]",
                        "data-[position*=bottom]:[--toast-calc-offset-y:calc(var(--toast-offset-y)*-1+var(--toast-index)*var(--toast-gap)*-1+var(--toast-swipe-movement-y))]",
                        // Default state transform
                        "data-[position*=top]:transform-[translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)+(var(--toast-index)*var(--toast-peek))+(var(--toast-shrink)*var(--toast-calc-height))))_scale(var(--toast-scale))]",
                        "data-[position*=bottom]:transform-[translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--toast-peek))-(var(--toast-shrink)*var(--toast-calc-height))))_scale(var(--toast-scale))]",
                        // Limited state
                        "data-limited:opacity-0 data-limited:pointer-events-none motion-reduce:transition-none",
                        // Expanded state
                        "data-expanded:h-(--toast-height)",
                        "data-position:data-expanded:transform-[translateX(var(--toast-swipe-movement-x))_translateY(var(--toast-calc-offset-y))]",
                        // Starting and ending animations
                        "data-[position*=top]:data-starting-style:transform-[translateY(calc(-100%-var(--toast-inset)))]",
                        "data-[position*=bottom]:data-starting-style:transform-[translateY(calc(100%+var(--toast-inset)))]",
                        "data-ending-style:opacity-0",
                        // Ending animations (direction-aware)
                        "data-[position*=top]:data-ending-style:not-data-limited:not-data-swipe-direction:transform-[translateY(calc(-100%-var(--toast-inset)))]",
                        "data-[position*=bottom]:data-ending-style:not-data-limited:not-data-swipe-direction:transform-[translateY(calc(100%+var(--toast-inset)))]",
                        "data-ending-style:data-[swipe-direction=left]:transform-[translateX(calc(var(--toast-swipe-movement-x)-100%-var(--toast-inset)))_translateY(var(--toast-calc-offset-y))]",
                        "data-ending-style:data-[swipe-direction=right]:transform-[translateX(calc(var(--toast-swipe-movement-x)+100%+var(--toast-inset)))_translateY(var(--toast-calc-offset-y))]",
                        "data-ending-style:data-[swipe-direction=up]:transform-[translateY(calc(var(--toast-swipe-movement-y)-100%-var(--toast-inset)))]",
                        "data-ending-style:data-[swipe-direction=down]:transform-[translateY(calc(var(--toast-swipe-movement-y)+100%+var(--toast-inset)))]",
                        // Ending animations (expanded)
                        "data-expanded:data-ending-style:data-[swipe-direction=left]:transform-[translateX(calc(var(--toast-swipe-movement-x)-100%-var(--toast-inset)))_translateY(var(--toast-calc-offset-y))]",
                        "data-expanded:data-ending-style:data-[swipe-direction=right]:transform-[translateX(calc(var(--toast-swipe-movement-x)+100%+var(--toast-inset)))_translateY(var(--toast-calc-offset-y))]",
                        "data-expanded:data-ending-style:data-[swipe-direction=up]:transform-[translateY(calc(var(--toast-swipe-movement-y)-100%-var(--toast-inset)))]",
                        "data-expanded:data-ending-style:data-[swipe-direction=down]:transform-[translateY(calc(var(--toast-swipe-movement-y)+100%+var(--toast-inset)))]"
                      )}
                      data-position={toastPosition}
                      key={toast.id}
                      swipeDirection={
                        toastPosition.includes("center")
                          ? [isTop ? "up" : "down"]
                          : toastPosition.includes("left")
                          ? ["left", isTop ? "up" : "down"]
                          : ["right", isTop ? "up" : "down"]
                      }
                      toast={toast}
                    >
                      <ToastMessage toast={toast} />
                    </ToastRoot>
                  );
                })}
              </ToastViewport>
            </ToastPortal>
          );
        }
      )}
    </>
  );
}

function AnchoredToasts() {
  const { toasts } = Toast.useToastManager();

  return (
    <ToastPortal data-slot="toast-portal-anchored">
      <ToastViewport
        className="outline-none"
        data-slot="toast-viewport-anchored"
      >
        {toasts.map((toast) => {
          const tooltipStyle =
            (toast.data as ToastData | undefined)?.tooltipStyle ?? false;
          const positionerProps = toast.positionerProps;

          if (!positionerProps?.anchor) {
            return null;
          }

          return (
            <ToastPositioner
              className="z-50 max-w-[min(--spacing(64),var(--available-width))]"
              data-slot="toast-positioner"
              key={toast.id}
              sideOffset={positionerProps.sideOffset ?? 4}
              toast={toast}
            >
              <ToastRoot
                baseClassName={cn(
                  "relative text-balance border bg-popover not-dark:bg-clip-padding text-popover-foreground text-xs transition-[scale,opacity] motion-reduce:transition-none before:pointer-events-none before:absolute before:inset-0 before:shadow-[0_1px_--theme(--color-black/6%)] data-ending-style:scale-98 data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
                  tooltipStyle
                    ? "rounded-md shadow-md/5 before:rounded-[calc(var(--radius-md)-1px)]"
                    : "rounded-lg shadow-lg/5 before:rounded-[calc(var(--radius-lg)-1px)]"
                )}
                data-slot="toast-popup"
                toast={toast}
              >
                {tooltipStyle ? (
                  <ToastContent className="px-2 py-1">
                    <ToastTitle className="font-normal" />
                  </ToastContent>
                ) : (
                  <ToastMessage toast={toast} anchored />
                )}
              </ToastRoot>
            </ToastPositioner>
          );
        })}
      </ToastViewport>
    </ToastPortal>
  );
}

const ToasterExport = Object.assign(Toaster, {
  Root: ToastRoot,
  Provider: ToastProvider,
  Portal: ToastPortal,
  Viewport: ToastViewport,
  Positioner: ToastPositioner,
  Content: ToastContent,
  Title: ToastTitle,
  Description: ToastDescription,
  Action: ToastAction,
  Close: ToastClose,
  Icon: ToastIcon,
});

export {
  ToasterExport as Toaster,
  stackedToastManager as toastManager,
  anchoredToastManager,
  ToastRoot,
  ToastProvider,
  ToastPortal,
  ToastViewport,
  ToastPositioner,
  ToastContent,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
  ToastIcon,
  type ToasterProps,
  type ToastRootProps,
  type ToastPosition,
  type ToastType,
  type ToastData,
  type PositionedToastAddOptions,
  type PositionedToastManager,
};
