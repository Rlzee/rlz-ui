import { showcaseComponentStyles } from "../showcase-component-styles";
import { cossButton } from "./coss-button";

/**
 * Adapted from coss ui's MIT-licensed registry (see NOTICE.md).
 * Styling only: no coss components, primitives or new parts are installed.
 */
export const cossComponentStyles = {
  ...showcaseComponentStyles({
    card: {
      Root: "relative gap-0 rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-[0_1px_2px_0_rgb(0_0_0/0.05)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:shadow-[inset_0_1px_0_rgb(0_0_0/0.04)] dark:before:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]",
      Header: "gap-1.5 p-6",
      Title:
        "font-sans text-base font-semibold leading-none tracking-[-0.02em]",
      Description: "text-sm leading-relaxed text-muted-foreground",
      Body: "flex-1 px-6 pb-6",
      Footer: "flex items-center border-t border-border bg-muted/40 px-6 py-4",
    },
    input: {
      Root: "relative h-9 rounded-lg border border-input bg-background shadow-[0_1px_2px_0_rgb(0_0_0/0.05),inset_0_1px_0_rgb(0_0_0/0.04)] dark:bg-input/30 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] has-focus-visible:ring-ring/25 has-focus-visible:ring-[3px] [&_input]:h-[34px] [&_input]:leading-[34px]",
    },
    checkbox: {
      Root: "size-4 rounded-[4px] border-input bg-background shadow-[0_1px_2px_0_rgb(0_0_0/0.05),inset_0_1px_0_rgb(0_0_0/0.04)] data-checked:border-primary data-checked:shadow-none dark:data-unchecked:bg-input/30",
      Indicator: "rounded-[4px]",
      Icon: "size-3 stroke-[3]",
    },
    switch: {
      Root: "h-[22px] w-[38px] rounded-full border-0 p-[2px] data-unchecked:bg-input data-checked:bg-primary data-checked:shadow-none",
      Thumb:
        "size-[18px] rounded-full bg-background shadow-[0_1px_2px_0_rgb(0_0_0/0.12)] dark:data-unchecked:bg-foreground data-checked:bg-background data-checked:translate-x-4 data-unchecked:translate-x-0",
    },
    progress: {
      Track: "h-1 rounded-full bg-muted",
      Indicator: "rounded-full bg-primary",
    },
  }),
  button: cossButton,
  backdrop: {
    props: {},
    variants: {
      blur: [
        { value: "true", classes: "backdrop-blur-sm bg-background/32" },
        { value: "false" },
      ],
    },
  },
  "alert-dialog": {
    props: {},
    variants: {},
    partClasses: {
      Popup:
        "relative row-start-2 grid-cols-1 content-start gap-x-0 gap-y-2 flex max-h-full min-h-0 w-full min-w-0 max-w-lg origin-center flex-col rounded-2xl border bg-popover not-dark:bg-clip-padding text-popover-foreground opacity-[calc(1-var(--nested-dialogs))] shadow-lg/5 transition-[scale,opacity,translate] duration-200 ease-in-out will-change-transform before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:opacity-0 data-starting-style:opacity-0 sm:scale-[calc(1-0.1*var(--nested-dialogs))] sm:data-ending-style:scale-98 sm:data-starting-style:scale-98 dark:before:shadow-[0_-1px_--theme(--color-white/6%)] has-[[data-slot=alert-dialog-media]]:grid has-[[data-slot=alert-dialog-media]]:grid-cols-[auto_1fr] has-[[data-slot=alert-dialog-media]]:*:data-[slot=alert-dialog-title]:pl-6 has-[[data-slot=alert-dialog-media]]:*:data-[slot=alert-dialog-description]:pl-6",
      Actions:
        "col-span-full flex flex-col-reverse gap-2 px-6 sm:flex-row sm:justify-end sm:rounded-b-[calc(var(--radius-2xl)-1px)] border-t bg-muted/72 py-4",
      Title: "ui-title col-start-[-2] px-6 pt-6",
      Description: "ui-description col-start-[-2] px-6 pb-4",
      Viewport:
        "fixed inset-0 z-50 grid grid-rows-[1fr_auto_3fr] justify-items-center p-4",
      Media:
        "col-start-1 row-start-1 row-span-2 ml-6 mt-6 inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-accent *:[svg:not([class*='size-'])]:size-6",
    },
  },
  alert: {
    props: {},
    variants: {
      variant: [
        {
          value: "default",
          partClasses: {
            Root: "bg-transparent dark:bg-input/32 [&>svg]:text-muted-foreground",
          },
        },
        {
          value: "error",
          partClasses: {
            Root: "border-destructive/32 bg-destructive/4 [&>svg]:text-destructive",
          },
        },
        {
          value: "info",
          partClasses: {
            Root: "border-info/32 bg-info/4 [&>svg]:text-info",
          },
        },
        {
          value: "success",
          partClasses: {
            Root: "border-success/32 bg-success/4 [&>svg]:text-success",
          },
        },
        {
          value: "warning",
          partClasses: {
            Root: "border-warning/32 bg-warning/4 [&>svg]:text-warning",
          },
        },
      ],
    },
    partClasses: {
      Root: "relative grid w-full items-start gap-x-2 gap-y-0.5 rounded-xl border px-3.5 py-3 text-card-foreground text-sm has-[>svg]:has-data-[slot=alert-action]:grid-cols-[calc(var(--spacing)*4)_1fr_auto] has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-data-[slot=alert-action]:grid-cols-[1fr_auto] has-[>svg]:gap-x-2 [&>svg]:h-lh [&>svg]:w-4",
      Title: "font-medium [svg~&]:col-start-2",
      Description:
        "flex flex-col gap-2.5 text-muted-foreground [svg~&]:col-start-2",
      Action:
        "flex gap-1 max-sm:col-start-2 max-sm:mt-2 sm:row-start-1 sm:row-end-3 sm:self-center sm:[[data-slot=alert-description]~&]:col-start-2 sm:[[data-slot=alert-title]~&]:col-start-2 sm:[svg~&]:col-start-2 sm:[svg~[data-slot=alert-description]~&]:col-start-3 sm:[svg~[data-slot=alert-title]~&]:col-start-3",
    },
  },
};
