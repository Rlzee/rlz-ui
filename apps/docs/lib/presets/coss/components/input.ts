import type { PresetComponentCustomization } from "@rlz/registry";

/** coss ui Input (MIT; see ../NOTICE.md), adapted to a single native input. */
export const cossInputBase = [
  // The original wrapper adds two border pixels around the 8.5 / 7.5 input.
  "inline-flex h-9 w-full min-w-0 items-center text-base text-foreground leading-8.5 outline-none sm:h-8 sm:text-sm sm:leading-7.5",
  "[transition:background-color_5000000s_ease-in-out_0s,box-shadow_150ms_cubic-bezier(0.4,0,0.2,1)] placeholder:text-muted-foreground/72 autofill:[-webkit-text-fill-color:var(--foreground)]",
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-64",
  "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none [&::-webkit-search-results-button]:appearance-none [&::-webkit-search-results-decoration]:appearance-none",
  "[&[type=file]]:text-muted-foreground file:me-3 file:bg-transparent file:font-medium file:text-foreground file:text-sm",
].join(" ");

export const cossInputChrome = [
  "rounded-lg border border-input not-dark:bg-clip-padding px-[calc(--spacing(3)-1px)] shadow-xs/5 ring-ring/24",
  // Inputs cannot render the wrapper's ::before. Draw its edge highlights inset.
  "not-disabled:not-focus-visible:not-aria-invalid:inset-shadow-[0_-1px_--theme(--color-black/4%)]",
  "dark:not-disabled:not-focus-visible:not-aria-invalid:inset-shadow-[0_1px_--theme(--color-white/6%)]",
  "aria-invalid:border-destructive/36 focus-visible:border-ring focus-visible:ring-[3px]",
  "focus-visible:aria-invalid:border-destructive/64 focus-visible:aria-invalid:ring-destructive/16 dark:aria-invalid:ring-destructive/24",
  "autofill:bg-foreground/4 dark:autofill:bg-foreground/8",
  "[:disabled,:focus-visible,[aria-invalid]]:shadow-none",
].join(" ");

export const cossInput: PresetComponentCustomization = {
  partClasses: { Root: `${cossInputBase} ${cossInputChrome} bg-background dark:bg-input/32` },
  variants: { variant: [] },
};
