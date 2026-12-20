import { showcaseComponentStyles } from "../component-styles";

export const greyComponentStyles = showcaseComponentStyles({
  button: {
    Root: "rounded-none px-3 font-normal shadow-none transition-colors",
  },
  card: {
    Root: "gap-5 rounded-none border border-border bg-card shadow-none has-[>[data-slot=card-footer]]:pb-0",
    Title: "text-base font-semibold tracking-normal",
    Footer: "border-t border-border bg-accent/17 px-6 py-4",
  },
  input: {
    Root: "rounded-none border-border bg-input shadow-none",
  },
  textarea: {
    Root: "rounded-none border-border bg-input shadow-none",
  },
  badge: {
    Root: "rounded-none font-normal shadow-none",
  },
  checkbox: {
    Root: "rounded-none shadow-none",
    Indicator: "rounded-none",
  },
  switch: {
    Root: "rounded-none shadow-none data-checked:shadow-none",
    Thumb: "rounded-none",
  },
  slider: {
    Track: "rounded-none",
    Indicator: "rounded-none",
    Thumb: "rounded-none",
  },
  select: {
    Trigger: "rounded-none font-normal shadow-none",
    Popup: "rounded-none border-border bg-popover shadow-none",
    Item: "text-sm before:rounded-none hover:before:rounded-none data-highlighted:before:rounded-none",
  },
  popover: {
    Popup: "rounded-none border-border bg-popover shadow-none",
  },
  dialog: {
    Popup: "rounded-none border-border bg-popover shadow-none",
  },
  "alert-dialog": {
    Popup: "rounded-none border-border bg-popover shadow-none",
  },
  tabs: {
    List: "rounded-none",
    Tab: "rounded-none font-normal",
  },
  progress: {
    Track: "rounded-none",
  },
});
