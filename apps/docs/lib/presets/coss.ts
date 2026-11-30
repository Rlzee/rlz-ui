import { showcaseComponentStyles } from "../showcase-component-styles";

/**
 * Adapted from coss ui's MIT-licensed registry (see NOTICE.md).
 * Styling only: no coss components, primitives or new parts are installed.
 */
export const cossComponentStyles = showcaseComponentStyles({
  button: {
    Root: "relative cursor-pointer gap-2 rounded-lg border border-primary px-3 font-medium shadow-[0_1px_2px_0_rgb(0_0_0/0.12),inset_0_1px_0_0_rgb(255_255_255/0.16)] transition-shadow before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] hover:brightness-95 active:shadow-none disabled:shadow-none disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background [&_svg]:opacity-80",
  },
  card: {
    Root: "relative gap-0 rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-[0_1px_2px_0_rgb(0_0_0/0.05)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:shadow-[inset_0_1px_0_rgb(0_0_0/0.04)] dark:before:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]",
    Header: "gap-1.5 p-6",
    Title: "font-sans text-base font-semibold leading-none tracking-[-0.02em]",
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
    Thumb: "size-[18px] rounded-full bg-background shadow-[0_1px_2px_0_rgb(0_0_0/0.12)] dark:data-unchecked:bg-foreground data-checked:bg-background data-checked:translate-x-4 data-unchecked:translate-x-0",
  },
  progress: {
    Track: "h-1 rounded-full bg-muted",
    Indicator: "rounded-full bg-primary",
  },
});
