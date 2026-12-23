import { showcaseComponentStyles } from "../component-styles";

export const terminalComponentStyles = showcaseComponentStyles({
  button: {
    Root: "rounded-none border border-primary px-4 font-mono text-xs font-bold uppercase tracking-wider shadow-none transition-[background-color,box-shadow] focus-visible:state-focus-ring",
  },
  card: {
    Root: "gap-5 rounded-none border border-primary/70 bg-card pt-0 pb-5 shadow-[0_0_16px_-8px_var(--primary)] dark:border dark:border-primary/70 dark:ring-0 dark:bg-[repeating-linear-gradient(0deg,transparent_0px,transparent_3px,#66ff0005_3px,#66ff0005_4px)]",
    Header: "gap-2 border-b border-primary/40 bg-accent/40 px-5 py-3",
    Title:
      "flex items-center gap-2 font-mono text-sm font-bold uppercase tracking-widest text-primary before:content-['>_'] dark:[text-shadow:0_0_10px_var(--primary)]",
    Description: "font-mono text-xs leading-relaxed text-muted-foreground",
    Body: "px-5 font-mono text-sm",
    Footer: "gap-3 border-t border-primary/30 px-5 pt-4",
  },
  input: {
    Root: "min-h-10 rounded-none border border-border bg-input font-mono text-sm shadow-none caret-primary placeholder:text-muted-foreground [:where(&:not([data-variant=ghost]))]:shadow-none",
  },
  textarea: {
    Root: "min-h-28 rounded-none border-border bg-input font-mono text-sm leading-relaxed caret-primary",
  },
  badge: {
    Root: "rounded-none border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider",
  },
  checkbox: {
    Root: "size-5 rounded-none border-primary bg-input data-checked:shadow-none",
    Indicator: "rounded-none [&_svg:not([class*='size-'])]:size-4",
  },
  switch: {
    Root: "h-6 w-11 rounded-none border-2 border-primary p-0.5 data-unchecked:bg-input data-checked:bg-accent data-checked:shadow-none",
    Thumb:
      "size-4 rounded-none data-unchecked:bg-muted-foreground dark:data-unchecked:bg-muted-foreground data-checked:bg-primary data-checked:translate-x-5 rtl:data-checked:-translate-x-5",
  },
  slider: {
    Track:
      "rounded-none border border-border bg-accent data-[orientation=horizontal]:h-2 data-[orientation=vertical]:w-2",
    Indicator: "rounded-none bg-primary",
    Thumb:
      "size-4 rounded-none border border-primary bg-background outline-0 shadow-[0_0_8px_-2px_var(--primary)]",
  },
  progress: {
    Track: "h-3 rounded-none border border-border bg-background/47",
    Indicator:
      "bg-[repeating-linear-gradient(90deg,var(--primary)_0px,var(--primary)_7px,transparent_7px,transparent_10px)]",
    Label: "font-mono text-xs font-bold uppercase tracking-wider text-warning",
    Value: "font-mono text-xs text-primary",
  },
  "radio-group": {
    Root: "size-5 rounded-none border border-primary data-checked:bg-primary",
    Indicator: "before:rounded-none before:bg-primary-foreground",
  },
  select: {
    Trigger:
      "min-h-10 rounded-none border border-primary bg-input font-mono text-xs font-bold uppercase tracking-wide shadow-none data-popup-open:bg-accent data-popup-open:text-primary",
    Popup:
      "rounded-none border-primary/70 bg-popover shadow-[0_0_16px_-8px_var(--primary)]",
    Item: "py-3 pl-4 font-mono text-xs hover:before:rounded-none data-highlighted:before:rounded-none",
    GroupLabel: "font-mono text-[10px] uppercase tracking-widest text-warning",
  },
  tabs: {
    List: "gap-1 border-b border-primary/50",
    Tab: "rounded-none font-mono text-xs font-bold uppercase tracking-wider before:rounded-none data-active:text-primary",
    Indicator: "rounded-none",
  },
  popover: {
    Popup:
      "rounded-none border-primary/70 bg-popover shadow-[0_0_16px_-8px_var(--primary)]",
    Title: "font-mono text-sm font-bold uppercase tracking-wider text-primary",
  },
  dialog: {
    Popup:
      "rounded-none border-primary/70 bg-popover shadow-[0_0_30px_-12px_var(--primary)]",
    Title: "font-mono text-lg font-bold uppercase tracking-wider text-primary",
    Footer: "border-t border-primary/30 bg-accent/40",
  },
  "alert-dialog": {
    Popup:
      "rounded-none border-warning bg-popover shadow-[0_0_24px_-12px_var(--warning)]",
    Title: "font-mono text-lg font-bold uppercase tracking-wider text-warning",
  },
  accordion: {
    Item: "mb-2 rounded-none border border-primary/40 px-4 last:border-b",
    Trigger:
      "font-mono text-xs font-bold uppercase tracking-wider text-primary",
    Panel: "font-mono text-xs leading-relaxed",
    Icon: "text-warning",
  },
  avatar: {
    Root: "rounded-none border border-primary",
    Fallback: "bg-accent font-mono font-bold text-primary",
  },
});

terminalComponentStyles.button!.variants = {
  variant: [
    {
      value: "primary",
      classes:
        "bg-primary text-primary-foreground hover:bg-primary/85 dark:shadow-[0_0_12px_-5px_var(--primary)]",
    },
    {
      value: "outline",
      classes:
        "border border-primary bg-transparent text-primary hover:bg-accent",
    },
    {
      value: "secondary",
      classes: "border-warning bg-secondary text-warning hover:bg-accent",
    },
    {
      value: "ghost",
      classes:
        "border-transparent bg-transparent text-primary hover:border-primary/40 hover:bg-accent",
    },
    {
      value: "link",
      classes:
        "border-transparent bg-transparent text-warning underline-offset-4 hover:underline",
    },
    {
      value: "destructive",
      classes:
        "border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/85 focus-visible:ring-destructive/30",
    },
  ],
};
terminalComponentStyles.badge!.variants = {
  variant: [
    { value: "primary", classes: "border-primary bg-primary/10 text-primary" },
    {
      value: "secondary",
      classes: "border-warning/60 bg-warning/10 text-warning",
    },
    {
      value: "outline",
      classes: "border-border bg-transparent text-foreground",
    },
    {
      value: "error",
      classes: "border-destructive/60 bg-destructive/10 text-destructive",
    },
    { value: "info", classes: "border-info/60 bg-info/10 text-info" },
    {
      value: "success",
      classes: "border-success/60 bg-success/10 text-success",
    },
    {
      value: "warning",
      classes: "border-warning/60 bg-warning/10 text-warning",
    },
  ],
};
