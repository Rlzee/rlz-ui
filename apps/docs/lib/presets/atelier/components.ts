import { showcaseComponentStyles } from "../component-styles";

export const atelierComponentStyles = showcaseComponentStyles({
  button: {
    Root: "rounded-none border border-foreground px-5 text-xs uppercase tracking-[0.12em] shadow-[3px_3px_0_var(--border)] active:translate-y-px active:shadow-none",
  },
  card: {
    Root: "gap-5 rounded-none border-2 border-foreground bg-card shadow-[5px_5px_0_var(--border)] has-[>[data-slot=card-footer]]:pb-0",
    Title: "text-base font-normal uppercase tracking-[0.08em]",
    Footer: "border-t-2 border-foreground bg-accent px-6 py-4",
  },
  input: {
    Root: "rounded-none border-0 border-b-2 border-foreground bg-transparent shadow-none",
  },
  checkbox: {
    Root: "rounded-none border-foreground",
    Indicator: "rounded-none",
  },
  switch: {
    Root: "h-6 w-11 rounded-none border-2 border-foreground p-0.5",
    Thumb: "size-4 rounded-none data-checked:translate-x-5",
  },
  select: {
    // Match the trigger's px-5 so the popup stays left-aligned with it.
    Item: "pl-5",
  },
});
