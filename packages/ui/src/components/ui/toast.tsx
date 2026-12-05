"use client";

import { Toast } from "@base-ui/react/toast";
import type { ToastManagerAddOptions } from "@base-ui/react/toast";
import { cn } from "cn";
import { cva, type VariantProps } from "class-variance-authority";
import { buttonVariants } from "@rlz/ui/components/ui/button";
import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";

/* ------------------------------ Types ------------------------------ */

type ToastVariantsType =
  | "default"
  | "success"
  | "error"
  | "loading"
  | "warning"
  | "info";

const ToastVariants: Record<
  ToastVariantsType,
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

type PositionedToastAddOptions = ToastManagerAddOptions<object> & {
  position?: ToastPosition;
};

type PositionedToastManager = ReturnType<typeof Toast.createToastManager> & {
  add: (options: PositionedToastAddOptions) => string;
};

/* ------------------------------ Toast Managers ------------------------------ */

const stackedToastManager =
  Toast.createToastManager() as PositionedToastManager;
const anchoredToastManager = Toast.createToastManager();

/* ------------------------------ Toast Provider ------------------------------ */

const toastVariants = cva("", {
  variants: {
    appearance: {
      default: "",
    },
  },
  defaultVariants: {
    appearance: "default",
  },
});

/** Shared styling for both layouts; layout selection stays on Toaster.variant. */
function ToastRoot({
  appearance,
  baseClassName,
  className,
  ...props
}: Toast.Root.Props &
  VariantProps<typeof toastVariants> & {
    baseClassName?: string;
  }) {
  return (
    <Toast.Root
      data-slot="toast"
      className={cn(baseClassName, toastVariants({ appearance }), className)}
      {...props}
    />
  );
}

type ToasterProps = VariantProps<typeof toastVariants> & {
  variant?: "stacked" | "anchored";
  defaultPosition?: ToastPosition;
};

function Toaster({
  variant = "stacked",
  defaultPosition = "bottom-right",
  appearance,
  children,
}: React.PropsWithChildren<ToasterProps>) {
  const manager =
    variant === "anchored" ? anchoredToastManager : stackedToastManager;

  return (
    <Toast.Provider toastManager={manager}>
      {children}
      {variant === "anchored" ? (
        <AnchoredToasts appearance={appearance} />
      ) : (
        <StackedToasts
          defaultPosition={defaultPosition}
          appearance={appearance}
        />
      )}
    </Toast.Provider>
  );
}

/* ------------------------------ Stacked Toasts ------------------------------ */

function StackedToasts({
  defaultPosition = "bottom-right",
  appearance,
}: VariantProps<typeof toastVariants> & {
  defaultPosition?: ToastPosition;
}) {
  const { toasts } = Toast.useToastManager();
  const groupedToasts = toasts.reduce<Map<ToastPosition, typeof toasts>>(
    (acc, toast) => {
      const toastPosition = ((toast as { position?: ToastPosition }).position ??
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
            <Toast.Portal data-slot="toast-portal" key={toastPosition}>
              <Toast.Viewport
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
                  const Icon = toast.type
                    ? ToastVariants[toast.type as ToastVariantsType]
                    : null;

                  return (
                    <ToastRoot
                      appearance={appearance}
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
                        "data-limited:opacity-0",
                        // Expanded state
                        "data-expanded:h-(--toast-height)",
                        "data-position:data-expanded:transform-[translateX(var(--toast-swipe-movement-x))_translateY(var(--toast-calc-offset-y))]",
                        // Starting and ending animations
                        "data-[position*=top]:data-starting-style:transform-[translateY(calc(-100%-var(--toast-inset)))]",
                        "data-[position*=bottom]:data-starting-style:transform-[translateY(calc(100%+var(--toast-inset)))]",
                        "data-ending-style:opacity-0",
                        // Ending animations (direction-aware)
                        "data-ending-style:not-data-limited:not-data-swipe-direction:transform-[translateY(calc(100%+var(--toast-inset)))]",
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
                      <Toast.Content className="pointer-events-auto flex items-center justify-between gap-0.5 overflow-hidden px-3.5 py-3 text-sm transition-opacity duration-250 data-behind:pointer-events-none data-behind:opacity-0 data-expanded:opacity-100">
                        <div className="flex gap-2">
                          {Icon && (
                            <div
                              className="[&>svg]:h-4 [&>svg]:w-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
                              data-slot="toast-icon"
                            >
                              <Icon className="in-data-[type=loading]:animate-spin in-data-[type=error]:text-destructive in-data-[type=info]:text-info in-data-[type=success]:text-success in-data-[type=warning]:text-warning in-data-[type=loading]:opacity-80" />
                            </div>
                          )}

                          <div className="flex flex-col">
                            <Toast.Title
                              className="font-medium"
                              data-slot="toast-title"
                            />
                            <Toast.Description
                              className="text-muted-foreground"
                              data-slot="toast-description"
                            />
                          </div>
                        </div>
                        {toast.actionProps && (
                          <Toast.Action
                            className={buttonVariants({ size: "xs" })}
                            data-slot="toast-action"
                          >
                            {toast.actionProps.children}
                          </Toast.Action>
                        )}
                      </Toast.Content>
                    </ToastRoot>
                  );
                })}
              </Toast.Viewport>
            </Toast.Portal>
          );
        }
      )}
    </>
  );
}

/* ------------------------------ Anchored Toasts ------------------------------ */

function AnchoredToasts({ appearance }: VariantProps<typeof toastVariants>) {
  const { toasts } = Toast.useToastManager();

  return (
    <Toast.Portal data-slot="toast-portal-anchored">
      <Toast.Viewport
        className="outline-none"
        data-slot="toast-viewport-anchored"
      >
        {toasts.map((toast) => {
          const Icon = toast.type
            ? ToastVariants[toast.type as ToastVariantsType]
            : null;
          const tooltipStyle =
            (toast.data as { tooltipStyle?: boolean })?.tooltipStyle ?? false;
          const positionerProps = toast.positionerProps;

          if (!positionerProps?.anchor) {
            return null;
          }

          return (
            <Toast.Positioner
              className="z-50 max-w-[min(--spacing(64),var(--available-width))]"
              data-slot="toast-positioner"
              key={toast.id}
              sideOffset={positionerProps.sideOffset ?? 4}
              toast={toast}
            >
              <ToastRoot
                appearance={appearance}
                baseClassName={cn(
                  "relative text-balance border bg-popover not-dark:bg-clip-padding text-popover-foreground text-xs transition-[scale,opacity] before:pointer-events-none before:absolute before:inset-0 before:shadow-[0_1px_--theme(--color-black/6%)] data-ending-style:scale-98 data-starting-style:scale-98 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
                  tooltipStyle
                    ? "rounded-md shadow-md/5 before:rounded-[calc(var(--radius-md)-1px)]"
                    : "rounded-lg shadow-lg/5 before:rounded-[calc(var(--radius-lg)-1px)]"
                )}
                data-slot="toast-popup"
                toast={toast}
              >
                {tooltipStyle ? (
                  <Toast.Content className="pointer-events-auto px-2 py-1">
                    <Toast.Title data-slot="toast-title" />
                  </Toast.Content>
                ) : (
                  <Toast.Content className="pointer-events-auto flex items-center justify-between gap-1.5 overflow-hidden px-3.5 py-3 text-sm">
                    <div className="flex gap-2">
                      {Icon && (
                        <div
                          className="[&>svg]:h-lh [&>svg]:w-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
                          data-slot="toast-icon"
                        >
                          <Icon className="in-data-[type=loading]:animate-spin in-data-[type=error]:text-destructive in-data-[type=info]:text-info in-data-[type=success]:text-success in-data-[type=warning]:text-warning in-data-[type=loading]:opacity-80" />
                        </div>
                      )}

                      <div className="flex flex-col gap-0.5">
                        <Toast.Title
                          className="font-medium"
                          data-slot="toast-title"
                        />
                        <Toast.Description
                          className="text-muted-foreground"
                          data-slot="toast-description"
                        />
                      </div>
                    </div>
                    {toast.actionProps && (
                      <Toast.Action
                        className={buttonVariants({ size: "xs" })}
                        data-slot="toast-action"
                      >
                        {toast.actionProps.children}
                      </Toast.Action>
                    )}
                  </Toast.Content>
                )}
              </ToastRoot>
            </Toast.Positioner>
          );
        })}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

/* ------------------------------ Exports ------------------------------ */

const ToasterExport = Object.assign(Toaster, { Root: ToastRoot });

// eslint-disable-next-line react-refresh/only-export-components
export {
  ToasterExport as Toaster,
  stackedToastManager as toastManager,
  anchoredToastManager,
};
