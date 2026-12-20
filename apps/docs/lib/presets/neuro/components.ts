import { showcaseComponentStyles } from "../component-styles";

const hardShadow = "shadow-[4px_4px_0_#101010]";

export const neuroComponentStyles = showcaseComponentStyles({
  button: {
    Root: "rounded-sm border-2 border-border px-4 font-bold shadow-[3px_3px_0_#101010] transition-[translate,box-shadow,background-color] duration-100 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none motion-reduce:transition-none",
  },
  card: {
    Root: `gap-5 rounded-lg border-2 border-border bg-card py-5 ${hardShadow} dark:border-2 dark:border-border dark:ring-0`,
    Header: "gap-2 px-5",
    Title: "text-xl font-black tracking-tight leading-tight",
    Description: "text-sm leading-relaxed text-muted-foreground",
    Body: "px-5",
    Footer: "gap-3 border-t-2 border-border bg-secondary/30 px-5 py-4 -mb-5",
  },
  input: {
    Root: "min-h-10 rounded-sm border-2 border-border bg-input font-medium [:where(&:not([data-variant=ghost]))]:shadow-[2px_2px_0_#101010]",
  },
  textarea: {
    Root: "min-h-28 rounded-sm border-2 border-border bg-input p-3 font-medium shadow-[2px_2px_0_#101010]",
  },
  badge: {
    Root: "rounded-sm border border-border px-2 py-1 text-[11px] font-bold shadow-[2px_2px_0_#101010]",
  },
  checkbox: {
    Root: "size-5 items-center justify-center rounded-sm border-2 border-border bg-input shadow-[2px_2px_0_#101010] data-checked:bg-secondary data-checked:text-secondary-foreground data-checked:shadow-[2px_2px_0_#101010]",
    Indicator:
      "inset-0 rounded-none text-secondary-foreground data-checked:bg-secondary",
    Icon: "size-4 stroke-3 text-secondary-foreground",
  },
  switch: {
    Root: "h-7 w-12 rounded-full border-2 border-border bg-input p-0.5 shadow-[2px_2px_0_#101010] data-unchecked:bg-background data-checked:bg-chart-4 data-checked:shadow-[2px_2px_0_#101010]",
    Thumb:
      "size-5 rounded-full border-2 border-[#101010] bg-card data-unchecked:bg-card dark:data-unchecked:bg-card data-checked:bg-[#fffcf2] data-checked:translate-x-5 rtl:data-checked:-translate-x-5",
  },
  "radio-group": {
    Root: "size-5 border-2 border-border bg-input shadow-[2px_2px_0_#101010] data-unchecked:border-2 data-checked:bg-secondary",
    Indicator: "before:size-2 before:bg-secondary-foreground",
  },
  slider: {
    Track:
      "rounded-sm border border-border bg-background data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
    Indicator: "rounded-none bg-secondary",
    Thumb:
      "size-5 rounded-sm border-2 border-border bg-card outline-0 shadow-[2px_2px_0_#101010]",
  },
  progress: {
    Track: "h-3 rounded-sm border border-border",
    Indicator: "bg-chart-4",
    Label: "text-sm font-bold",
    Value: "text-sm font-black",
  },
  select: {
    Trigger:
      "min-h-10 rounded-sm border-2 border-border bg-input px-3 font-bold shadow-[2px_2px_0_#101010] data-popup-open:bg-secondary data-popup-open:text-secondary-foreground",
    Popup: `rounded-sm border-2 border-border bg-popover ${hardShadow}`,
    Item: "py-3 font-medium hover:before:rounded-none hover:before:bg-secondary hover:text-secondary-foreground data-highlighted:before:rounded-none data-highlighted:before:bg-secondary data-highlighted:text-secondary-foreground",
    GroupLabel: "text-[10px] font-black uppercase tracking-wider",
  },
  tabs: {
    List: "gap-2",
    Tab: "rounded-sm border-2 border-border bg-card px-4 font-bold shadow-[2px_2px_0_#101010] before:rounded-none data-active:bg-secondary data-active:text-secondary-foreground",
    Indicator: "hidden",
  },
  popover: {
    Popup: `rounded-lg border-2 border-border bg-popover ${hardShadow}`,
    Title: "text-lg font-black",
  },
  dialog: {
    Popup:
      "rounded-lg border-2 border-border bg-popover shadow-[8px_8px_0_#101010]",
    Title: "text-2xl font-black tracking-tight",
    Footer: "border-t-2 border-border bg-secondary/30",
  },
  "alert-dialog": {
    Popup:
      "rounded-lg border-2 border-border bg-popover shadow-[8px_8px_0_#101010]",
    Title: "text-2xl font-black tracking-tight",
  },
  accordion: {
    Item: "mb-3 rounded-sm border-2 border-border bg-card px-4 shadow-[3px_3px_0_#101010] last:border-b-2",
    Trigger: "py-5 text-sm font-bold",
    Icon: "size-6 border border-border bg-secondary p-1 text-secondary-foreground",
    Panel: "text-sm leading-relaxed",
  },
  avatar: {
    Root: "rounded-full border-2 border-border shadow-[2px_2px_0_#101010]",
    Fallback: "bg-chart-4 font-black text-[#101010]",
  },
});

neuroComponentStyles.button!.variants = {
  variant: [
    {
      value: "primary",
      classes: "bg-primary text-primary-foreground hover:bg-primary/85",
    },
    {
      value: "outline",
      classes: "border-2 border-border bg-card text-foreground hover:bg-accent",
    },
    {
      value: "secondary",
      classes: "bg-secondary text-secondary-foreground hover:bg-secondary/85",
    },
    {
      value: "ghost",
      classes:
        "border-dashed border-border bg-transparent text-foreground shadow-none hover:bg-accent",
    },
    {
      value: "link",
      classes:
        "border-transparent bg-transparent text-foreground shadow-none underline underline-offset-4 hover:text-info",
    },
    {
      value: "destructive",
      classes:
        "border-border bg-destructive text-destructive-foreground hover:bg-destructive/85 focus-visible:ring-destructive/30",
    },
  ],
};
neuroComponentStyles.badge!.variants = {
  variant: [
    { value: "primary", classes: "bg-primary text-primary-foreground" },
    { value: "secondary", classes: "bg-secondary text-secondary-foreground" },
    {
      value: "outline",
      classes: "border border-border bg-card text-foreground",
    },
    { value: "error", classes: "bg-primary/25 text-foreground" },
    { value: "info", classes: "bg-accent text-accent-foreground" },
    { value: "success", classes: "bg-chart-4 text-[#101010]" },
    { value: "warning", classes: "bg-secondary text-secondary-foreground" },
  ],
};
