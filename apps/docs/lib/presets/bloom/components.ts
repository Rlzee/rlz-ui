import { showcaseComponentStyles } from "../component-styles";
import { bloomButton } from "./button";

export const bloomComponentStyles = showcaseComponentStyles({
  card: {
    Root: "gap-7 overflow-hidden rounded-[2rem] border-2 border-border/50 bg-card py-7 shadow-[0_12px_40px_-16px_color-mix(in_srgb,var(--primary)_25%,transparent)] dark:border-2 dark:ring-0",
    Header: "gap-3 px-7",
    Title: "text-2xl font-bold tracking-tight leading-tight",
    Description: "text-sm leading-relaxed text-muted-foreground",
    Body: "px-7",
    Footer:
      "mx-3 -mb-4 gap-3 rounded-[1.5rem] border-0 bg-secondary/70 px-4 py-4",
  },
  input: {
    Root: "h-12 min-h-12 rounded-full border-2 border-transparent bg-accent px-5 font-medium transition-[background-color,border-color,box-shadow] placeholder:text-muted-foreground/80 focus-visible:border-primary/40 focus-visible:bg-input [:where(&:not([data-variant=ghost]))]:px-5 [:where(&:not([data-variant=ghost]))]:shadow-none",
  },
  textarea: {
    Root: "min-h-32 rounded-3xl border-2 border-transparent bg-accent px-5 py-4 text-sm leading-relaxed focus-visible:border-primary/40 focus-visible:bg-input",
  },
  badge: {
    Root: "min-h-7 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em]",
  },
  checkbox: {
    Root: "size-6 items-center justify-center rounded-full border-2 border-border bg-card shadow-none data-checked:border-primary data-checked:shadow-none",
    Indicator:
      "inset-0 rounded-full [&_svg:not([class*='size-'])]:size-4 [&_svg]:stroke-3",
  },
  switch: {
    Root: "h-7 w-12 rounded-full border-2 border-transparent bg-accent p-0.5 data-unchecked:bg-accent data-checked:shadow-none",
    Thumb:
      "size-5 rounded-full shadow-sm data-unchecked:bg-card dark:data-unchecked:bg-card data-checked:bg-primary-foreground data-checked:translate-x-5 rtl:data-checked:-translate-x-5",
  },
  "radio-group": {
    Root: "size-6 border-2 border-border bg-card data-checked:border-primary data-checked:bg-primary data-unchecked:border-2",
    Indicator: "before:size-2.5 before:bg-primary-foreground",
    Group: "gap-4",
  },
  slider: {
    Control:
      "data-[orientation=horizontal]:py-3 data-[orientation=vertical]:px-3",
    Track:
      "rounded-full bg-accent data-[orientation=horizontal]:h-3 data-[orientation=vertical]:w-3",
    Indicator: "rounded-full",
    Thumb:
      "size-6 rounded-full border-4 border-primary bg-card shadow-md outline-0",
  },
  progress: {
    Track: "h-3 rounded-full",
    Indicator: "rounded-full bg-linear-to-r from-primary to-primary/60",
    Label: "font-bold text-sm",
    Value: "font-bold text-sm text-primary",
  },
  select: {
    Trigger:
      "h-12 rounded-full border-2 border-transparent bg-accent px-5 font-bold shadow-none data-popup-open:border-primary/40 data-popup-open:bg-accent data-popup-open:text-foreground",
    Popup: "rounded-3xl border-2 border-border/50 bg-popover p-1 shadow-xl",
    Item: "py-3 pl-4 pr-10 font-medium hover:before:rounded-2xl data-highlighted:before:rounded-2xl",
    GroupLabel: "px-4 py-3 text-[10px] font-bold uppercase tracking-widest",
  },
  popover: {
    Popup: "rounded-[2rem] border-2 border-border/50 bg-popover p-6 shadow-xl",
    Title: "text-lg font-bold",
  },
  dialog: {
    Popup: "rounded-[2.5rem] border-2 border-border/50 bg-popover shadow-2xl",
    Title: "text-2xl font-bold tracking-tight",
    Body: "px-8 py-8",
    Footer: "gap-3 border-0 bg-secondary/60 px-8 py-6",
  },
  "alert-dialog": {
    Popup:
      "rounded-[2.5rem] border-2 border-border/50 bg-popover p-8 shadow-2xl",
    Title: "text-2xl font-bold tracking-tight",
  },
  tabs: {
    List: "gap-1 rounded-full bg-accent p-1.5",
    Tab: "h-11 rounded-full px-5 font-bold before:rounded-full data-active:text-primary",
    Indicator: "rounded-full bg-card shadow-sm",
  },
  accordion: {
    Item: "mb-3 overflow-hidden rounded-3xl border-2 border-border/50 bg-card px-6 last:border-b-2",
    Trigger: "items-center py-5 text-base font-bold",
    Icon: "size-7 rounded-full bg-accent p-1.5 text-primary",
    Panel: "text-sm leading-relaxed",
  },
  avatar: {
    Root: "rounded-[38%] ring-4 ring-card shadow-sm",
    Fallback: "bg-secondary font-bold text-secondary-foreground",
  },
});

bloomComponentStyles.button = bloomButton;
bloomComponentStyles.input!.variants = {
  variant: [
    { value: "primary", classes: "bg-accent" },
    { value: "secondary", classes: "bg-secondary text-secondary-foreground" },
    {
      value: "ghost",
      classes: "border-transparent bg-transparent shadow-none",
    },
  ],
};
bloomComponentStyles.badge!.variants = {
  variant: [
    { value: "primary", classes: "bg-accent text-accent-foreground" },
    { value: "secondary", classes: "bg-secondary text-secondary-foreground" },
    {
      value: "outline",
      classes: "border-2 border-border bg-transparent text-foreground",
    },
    { value: "error", classes: "bg-destructive/15 text-destructive" },
    { value: "info", classes: "bg-info/15 text-info" },
    { value: "success", classes: "bg-success/15 text-success" },
    { value: "warning", classes: "bg-warning/15 text-warning" },
  ],
};
bloomComponentStyles.tabs!.variants = {
  variant: [
    {
      value: "default",
      classes:
        "rounded-full bg-card shadow-sm [:where(&[data-orientation=horizontal])]:top-1/2 [:where(&[data-orientation=horizontal])]:h-(--active-tab-height) [:where(&[data-orientation=horizontal])]:-translate-y-1/2 [:where(&[data-orientation=vertical])]:left-1/2 [:where(&[data-orientation=vertical])]:w-(--active-tab-width) [:where(&[data-orientation=vertical])]:-translate-x-1/2",
    },
    {
      value: "underline",
      classes:
        "bg-primary shadow-none data-[orientation=horizontal]:bottom-0 data-[orientation=horizontal]:h-1 data-[orientation=vertical]:end-0 data-[orientation=vertical]:w-1",
    },
  ],
};
