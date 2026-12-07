import type { RegistryPreset } from "@rlz/registry";

const white = "var(--color-white)";
const black = "var(--color-black)";
const neutral = (shade: number) => `var(--color-neutral-${shade})`;
// Native CSS equivalent of Tailwind's --alpha(), including its exact alpha.
const alpha = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;
const mix = (color: string, percent: number, other: string) =>
  `color-mix(in srgb, ${color} ${percent}%, ${other})`;
const token = (label: string, cssVar: string, light: string, dark = light) => ({
  label, cssVar,
  light: { value: light, swatch: light },
  dark: { value: dark, swatch: dark },
});

/** coss ui's semantic tokens, not a palette approximated with 8-bit hex colors. */
export const cossColors: RegistryPreset["colors"] = [
  {
    id: "primary", name: "PRIMARY", tokens: [
      token("Background", "--background", neutral(50), mix(neutral(950), 97, white)),
      token("Foreground", "--foreground", neutral(800), neutral(100)),
      token("Primary", "--primary", neutral(800), neutral(100)),
      token("Primary FG", "--primary-foreground", neutral(50), neutral(800)),
    ],
  },
  {
    id: "secondary-accent", name: "SECONDARY & ACCENT", tokens: [
      token("Secondary", "--secondary", alpha(black, 4), alpha(white, 4)),
      token("Secondary FG", "--secondary-foreground", neutral(800), neutral(100)),
      token("Accent", "--accent", alpha(black, 4), alpha(white, 4)),
      token("Accent FG", "--accent-foreground", neutral(800), neutral(100)),
    ],
  },
  {
    id: "ui-component", name: "UI COMPONENT", tokens: [
      token("Card", "--card", white, mix("var(--background)", 98, white)),
      token("Card FG", "--card-foreground", neutral(800), neutral(100)),
      token("Popover", "--popover", white, mix("var(--background)", 98, white)),
      token("Popover FG", "--popover-foreground", neutral(800), neutral(100)),
      token("Muted", "--muted", alpha(black, 4), alpha(white, 4)),
      token("Muted FG", "--muted-foreground", mix(neutral(500), 90, black), mix(neutral(500), 90, white)),
    ],
  },
  {
    id: "utility-form", name: "UTILITY & FORM", tokens: [
      token("Border", "--border", alpha(black, 8), alpha(white, 6)),
      token("Input", "--input", alpha(black, 10), alpha(white, 8)),
      token("Ring", "--ring", neutral(400), neutral(500)),
    ],
  },
  {
    id: "status-feedback", name: "STATUS & FEEDBACK", tokens: [
      token("Destructive", "--destructive", "var(--color-red-500)", mix("var(--color-red-500)", 90, white)),
      token("Destructive FG", "--destructive-foreground", "var(--color-red-700)", "var(--color-red-400)"),
      token("Info", "--info", "var(--color-blue-500)"),
      token("Info FG", "--info-foreground", "var(--color-blue-700)", "var(--color-blue-400)"),
      token("Success", "--success", "var(--color-emerald-500)"),
      token("Success FG", "--success-foreground", "var(--color-emerald-700)", "var(--color-emerald-400)"),
      token("Warning", "--warning", "var(--color-amber-500)"),
      token("Warning FG", "--warning-foreground", "var(--color-amber-700)", "var(--color-amber-400)"),
    ],
  },
  {
    id: "sidebar", name: "SIDEBAR", tokens: [
      token("Sidebar", "--sidebar", neutral(50), mix(neutral(950), 97, white)),
      // rlz-ui's existing sidebar reads this name; retain coss's name as well.
      token("Background", "--sidebar-background", "var(--sidebar)"),
      token("Foreground", "--sidebar-foreground", mix(neutral(800), 64, "var(--sidebar)"), mix(neutral(100), 64, "var(--sidebar)")),
      token("Primary", "--sidebar-primary", neutral(800), neutral(100)),
      token("Primary FG", "--sidebar-primary-foreground", neutral(50), neutral(800)),
      token("Accent", "--sidebar-accent", alpha(black, 4), alpha(white, 4)),
      token("Accent FG", "--sidebar-accent-foreground", neutral(800), neutral(100)),
      token("Border", "--sidebar-border", alpha(black, 6), alpha(white, 5)),
      token("Ring", "--sidebar-ring", neutral(400)),
    ],
  },
  {
    id: "charts", name: "CHARTS", tokens: [
      token("Chart 1", "--chart-1", "var(--color-orange-600)", "var(--color-blue-700)"),
      token("Chart 2", "--chart-2", "var(--color-teal-600)", "var(--color-emerald-500)"),
      token("Chart 3", "--chart-3", "var(--color-cyan-900)", "var(--color-amber-500)"),
      token("Chart 4", "--chart-4", "var(--color-amber-400)", "var(--color-purple-500)"),
      token("Chart 5", "--chart-5", "var(--color-amber-500)", "var(--color-rose-500)"),
    ],
  },
];
