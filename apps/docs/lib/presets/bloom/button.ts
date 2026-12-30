import type { PresetComponentCustomization } from "@rlzee/registry";

export const bloomButtonSizes = {
  xs: "h-8 gap-1.5 px-3 text-xs",
  sm: "h-10 gap-2 px-4 text-sm",
  md: "h-12 gap-2 px-6 text-sm",
  lg: "h-14 gap-2.5 px-7 text-base",
  xl: "h-16 gap-3 px-8 text-lg",
  "icon-xs": "size-8 p-0 [&>svg:not([class*='size-'])]:size-3.5",
  "icon-sm": "size-10 p-0 [&>svg:not([class*='size-'])]:size-4",
  "icon-md": "size-12 p-0 [&>svg:not([class*='size-'])]:size-5",
  "icon-lg": "size-14 p-0 [&>svg:not([class*='size-'])]:size-6",
  "icon-xl": "size-16 p-0 [&>svg:not([class*='size-'])]:size-7",
};

export const bloomButtonVariants = {
  primary:
    "border-primary bg-primary text-primary-foreground shadow-[0_4px_0_color-mix(in_srgb,var(--primary)_70%,black)] hover:bg-primary/90 hover:shadow-[0_5px_0_color-mix(in_srgb,var(--primary)_70%,black)] active:shadow-none",
  secondary:
    "border-secondary bg-secondary text-secondary-foreground shadow-[0_4px_0_color-mix(in_srgb,var(--secondary)_80%,var(--secondary-foreground))] hover:bg-secondary/80 active:shadow-none",
  outline:
    "border-border bg-card text-foreground shadow-[0_3px_0_var(--border)] hover:border-primary/40 hover:bg-accent/50 active:shadow-none",
  ghost:
    "border-transparent bg-transparent text-muted-foreground shadow-none hover:bg-accent hover:text-accent-foreground active:translate-y-0",
  link:
    "border-transparent bg-transparent text-primary shadow-none underline-offset-4 hover:underline active:translate-y-0",
  destructive:
    "border-destructive bg-destructive text-destructive-foreground shadow-[0_4px_0_color-mix(in_srgb,var(--destructive)_70%,black)] hover:bg-destructive/90 active:shadow-none focus-visible:ring-destructive/20",
};

export const bloomButton: PresetComponentCustomization = {
  partClasses: {
    Root: "relative inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full border-2 font-bold outline-none transition-[background-color,box-shadow,translate] duration-150 active:translate-y-0.5 motion-reduce:transition-none disabled:state-disabled focus-visible:state-focus-ring aria-invalid:state-invalid [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  },
  defaultVariants: { variant: "primary", size: "md" },
  variants: {
    size: Object.entries(bloomButtonSizes).map(([value, classes]) => ({ value, classes })),
    variant: Object.entries(bloomButtonVariants).map(([value, classes]) => ({ value, classes })),
  },
};
