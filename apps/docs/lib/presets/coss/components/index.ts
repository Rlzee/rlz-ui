import type { RegistryPreset } from "@rlz/registry";
import { cossButton } from "./button";
import { cossInput } from "./input";
import { cossBadge } from "./badge";

/**
 * Adapted from coss ui's MIT-licensed registry (see ../NOTICE.md).
 * Styling only: no coss components, primitives or new parts are installed.
 */
export const cossComponentStyles: NonNullable<RegistryPreset["components"]> = {
  button: cossButton,
  input: cossInput,
  badge: cossBadge,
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
  menu: {
    props: {},
    variants: {},
    partClasses: {
      Item: "group/menu-item relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:relative data-highlighted:z-0 data-highlighted:before:absolute data-highlighted:before:inset-0 data-highlighted:before:rounded-sm data-highlighted:before:-z-10 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
      CheckboxItem:
        "grid items-center gap-2 in-data-[side=none]:min-w-[calc(var(--anchor-width)+1.25rem)] cursor-default text-sm text-foreground outline-none rounded-sm py-1 px-2 data-highlighted:bg-accent/70 data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
      RadioItem:
        "relative flex cursor-default items-center gap-2 rounded-sm py-1 pr-2 pl-8 text-sm outline-none data-highlighted:bg-accent/70 data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
      SwitchItem:
        "grid items-center gap-2 in-data-[side=none]:min-w-[calc(var(--anchor-width)+1.25rem)] cursor-default text-sm text-foreground outline-none rounded-sm py-1 px-2 data-highlighted:bg-accent/70 data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
      SubmenuTrigger:
        "relative flex cursor-default justify-between items-center rounded-sm px-2 py-1 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-highlighted:relative data-highlighted:z-0 data-highlighted:text-accent-foreground data-highlighted:[&_svg:not([class*='text-'])]:text-accent-foreground data-highlighted:before:absolute data-highlighted:before:inset-0 data-highlighted:before:rounded-sm data-highlighted:before:bg-accent/70 data-highlighted:before:-z-10 data-popup-open:relative data-popup-open:z-0 data-popup-open:before:absolute data-popup-open:before:inset-0 data-popup-open:before:rounded-sm data-popup-open:before:bg-accent data-popup-open:before:-z-10 data-highlighted:data-popup-open:before:bg-accent",
    },
  },
  card: {
    props: {},
    variants: {},
    partClasses: {
      Root: "relative flex flex-col py-4 rounded-2xl border bg-card not-dark:bg-clip-padding text-card-foreground shadow-xs/5 before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
      Header:
        "grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 in-[[data-slot=card]:has(>[data-slot=card-body])]:pb-4",
      Title:
        "text-lg text-card-foreground leading-none font-semibold font-heading",
      Body: "flex-1 p-6 last:pb-0 in-[[data-slot=card]:has(>[data-slot=card-header]:not(.border-b))]:pt-0 in-[[data-slot=card]:has(>[data-slot=card-footer]:not(.border-t))]:pb-0",
      Footer:
        "flex items-center px-6 in-[[data-slot=card]:has(>[data-slot=card-body])]:pt-4",
    },
  },
  checkbox: {
    props: {},
    variants: {},
    partClasses: {
      Root: "relative inline-flex size-4.5 shrink-0 items-center justify-center rounded-[.25rem] border border-input bg-background not-dark:bg-clip-padding shadow-xs/5 outline-none ring-ring transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[3px] not-data-disabled:not-data-checked:not-aria-invalid:before:shadow-[0_1px_--theme(--color-black/4%)] focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-background aria-invalid:border-destructive/36 focus-visible:aria-invalid:border-destructive/64 focus-visible:aria-invalid:ring-destructive/48 data-disabled:cursor-not-allowed data-disabled:opacity-64 sm:size-4 dark:not-data-checked:bg-input/32 dark:aria-invalid:ring-destructive/24 dark:not-data-disabled:not-data-checked:not-aria-invalid:before:shadow-[0_-1px_--theme(--color-white/6%)] [[data-disabled],[data-checked],[aria-invalid]]:shadow-none",
      Indicator:
        "absolute -inset-px flex items-center justify-center rounded-[.25rem] text-primary-foreground data-unchecked:hidden data-checked:bg-primary data-indeterminate:text-foreground",
      Icon: "size-3.5 sm:size-3",
    },
  },
  dialog: {
    defaultVariants: {
      variant: "default",
    },
    props: {},
    variants: {
      variant: [
        {
          value: "bare",
          partClasses: {
            Footer:
              "in-[[data-slot=dialog-popup]:has([data-slot=dialog-body])]:pt-3 pt-4 pb-6",
          },
        },
        {
          value: "default",
          partClasses: {
            Popup: "bg-background",
            Footer: "border-t bg-muted/72 py-4",
            Header: "",
          },
        },
      ],
    },
    partClasses: {
      Viewport:
        "fixed inset-0 z-50 grid grid-rows-[1fr_auto_3fr] justify-items-center p-4",
      Popup:
        "relative row-start-2 flex max-h-full min-h-0 w-full min-w-0 max-w-lg origin-center flex-col rounded-2xl border bg-popover not-dark:bg-clip-padding text-popover-foreground opacity-[calc(1-var(--nested-dialogs))] shadow-lg/5 outline-none transition-[scale,opacity,translate] duration-200 ease-in-out will-change-transform before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity sm:scale-[calc(1-0.1*var(--nested-dialogs))] motion-safe:sm:data-ending-style:scale-98 motion-safe:sm:data-starting-style:scale-98 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
      Header:
        "flex flex-col gap-2 p-6 in-[[data-slot=dialog-popup]:has([data-slot=dialog-body])]:pb-3 max-sm:pb-4",
      Footer:
        "flex flex-col-reverse gap-2 px-6 sm:flex-row sm:justify-end sm:rounded-b-[calc(var(--radius-2xl)-1px)]",
      Body: "p-6 in-[[data-slot=dialog-popup]:has([data-slot=dialog-header])]:pt-1 in-[[data-slot=dialog-popup]:has([data-slot=dialog-footer]:not(.border-t))]:pb-1",
    },
  },
};
