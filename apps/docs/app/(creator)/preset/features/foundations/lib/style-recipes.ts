import { cn } from "@rlz/ui/lib/cn";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import {
  editGroupParts,
  type ComponentEdits,
  type GroupMember,
} from "@creator/features/style-groups/lib/style-groups";
import { SIMPLE_TARGETS } from "@creator/features/components/lib/simple-properties";
import { splitClasses } from "@creator/core/lib/appearance";

// Trusted, exportable class recipes, not a second styling layer.
export const STYLE_RECIPES = [
  {
    id: "outline",
    label: "Outline",
    classes:
      "rounded-md border dark:border border-border bg-background text-foreground shadow-none dark:shadow-none",
  },
  {
    id: "soft",
    label: "Soft",
    classes:
      "rounded-xl border-0 dark:border-0 bg-accent text-accent-foreground shadow-sm dark:shadow-sm",
  },
  {
    id: "brutal",
    label: "Brutal",
    classes:
      "rounded-none border-2 dark:border-2 dark:ring-0 border-foreground bg-background text-foreground shadow-[3px_3px_0_var(--foreground)] dark:shadow-[3px_3px_0_var(--foreground)] font-bold",
  },
  {
    id: "terminal",
    label: "Terminal",
    classes:
      "rounded-none border dark:border dark:ring-0 border-primary bg-background text-primary shadow-none dark:shadow-none font-mono uppercase tracking-wider",
  },
  {
    id: "glass",
    label: "Glass",
    classes:
      "rounded-xl border dark:border border-border bg-background/70 text-foreground backdrop-blur-md shadow-lg dark:shadow-lg",
  },
  {
    id: "gradient",
    label: "Gradient",
    classes:
      "rounded-xl border-0 dark:border-0 bg-linear-to-br from-primary to-primary/60 text-primary-foreground shadow-md dark:shadow-md",
  },
] as const;

export const BORDER_STYLES = [
  { id: "none", label: "None", classes: "border-0 dark:border-0 dark:ring-0" },
  {
    id: "subtle",
    label: "Subtle",
    classes: "border dark:border border-border dark:ring-0",
  },
  {
    id: "defined",
    label: "Defined",
    classes: "border-2 dark:border-2 border-border dark:ring-0",
  },
  {
    id: "bold",
    label: "Bold",
    classes: "border-2 dark:border-2 border-foreground dark:ring-0",
  },
] as const;

export const ELEVATION_STYLES = [
  { id: "flat", label: "Flat" },
  { id: "soft", label: "Soft" },
  { id: "hard", label: "Hard" },
  { id: "glow", label: "Glow" },
  { id: "inset", label: "Inset" },
  { id: "beveled", label: "Beveled" },
] as const;

export function elevationClasses(style: string, intensity: number) {
  const amount = [2, 4, 8][intensity];
  if (!amount || !ELEVATION_STYLES.some(({ id }) => id === style))
    return undefined;
  const values: Record<string, string> = {
    flat: "none",
    soft: `[0_${amount}px_${
      amount * 3
    }px_color-mix(in_srgb,var(--foreground)_15%,transparent)]`,
    hard: `[${amount}px_${amount}px_0_var(--foreground)]`,
    glow: `[0_0_${
      amount * 4
    }px_color-mix(in_srgb,var(--primary)_45%,transparent)]`,
    inset: `[inset_0_${
      amount / 2
    }px_${amount}px_color-mix(in_srgb,var(--foreground)_20%,transparent)]`,
    beveled: `[inset_0_1px_0_color-mix(in_srgb,var(--background)_70%,white),0_${
      amount / 2
    }px_${amount}px_color-mix(in_srgb,var(--foreground)_20%,transparent)]`,
  };
  return `shadow-${values[style]} dark:shadow-${values[style]}`;
}

export const MOTION_STYLES = [
  { id: "none", label: "None", classes: "transition-none duration-0" },
  {
    id: "snappy",
    label: "Snappy",
    classes:
      "transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out motion-reduce:transition-none",
  },
  {
    id: "gentle",
    label: "Gentle",
    classes:
      "transition-[color,background-color,border-color,box-shadow,transform] duration-300 ease-in-out motion-reduce:transition-none",
  },
] as const;

export type VisualStyleAction =
  | { kind: "recipe"; id: string }
  | { kind: "border"; id: string }
  | { kind: "elevation"; id: string; intensity: number }
  | { kind: "motion"; id: string };

export function visualStyle(action: VisualStyleAction) {
  if (action.kind === "recipe")
    return STYLE_RECIPES.find(({ id }) => id === action.id);
  if (action.kind === "border")
    return BORDER_STYLES.find(({ id }) => id === action.id);
  if (action.kind === "motion")
    return MOTION_STYLES.find(({ id }) => id === action.id);
  const classes = elevationClasses(action.id, action.intensity);
  const definition = ELEVATION_STYLES.find(({ id }) => id === action.id);
  return classes && definition ? { ...definition, classes } : undefined;
}

export function applyVisualStyle(
  edits: ComponentEdits,
  members: GroupMember[],
  action: VisualStyleAction
) {
  const style = visualStyle(action);
  if (!style || !members.length) return edits;
  const reset =
    action.kind === "recipe"
      ? "bg-none backdrop-blur-none font-sans font-medium normal-case tracking-normal dark:ring-0"
      : "";
  return editGroupParts(edits, members, (current) =>
    cn(current, reset, style.classes)
  );
}

/** Global recipes affect main surfaces, not icons, labels, or structural wrappers. */
export function globalStyleMembers() {
  return SIMPLE_TARGETS.filter((target) =>
    ["control", "surface"].includes(target.kind)
  );
}

/** Borders on decorative surfaces never implicitly restyle form fields. */
export function borderStyleMembers() {
  return SIMPLE_TARGETS.filter((target) => target.kind === "surface");
}

/** Only the base/dark border frame and the dark ring width changed by border recipes. */
function isSurfaceBorderToken(token: string) {
  const dark = token.startsWith("dark:");
  const base = (dark ? token.slice(5) : token).replace(/^!|!$/g, "");
  return (
    base === "border" ||
    base.startsWith("border-") ||
    (dark &&
      /^(?:ring|ring-(?:\d+(?:\.\d+)?|\[(?:length:)?[\d.]+(?:px|rem|em)\]))$/.test(
        base
      ))
  );
}

const tokenKey = (tokens: string[]) => [...new Set(tokens)].sort().join(" ");
const borderKey = (classes: string) =>
  tokenKey(splitClasses(classes).filter(isSurfaceBorderToken));

export function surfaceBordersAreOriginal(edits: ComponentEdits) {
  return borderStyleMembers().every(({ component, part }) => {
    const original = partsOf(component).find(
      ({ name }) => name === part
    )!.classes;
    const current =
      edits[component]?.partClasses?.[part] ??
      edits[component]?.baseClasses?.[part] ??
      original;
    return borderKey(current) === borderKey(original);
  });
}

export function resetSurfaceBorders(edits: ComponentEdits) {
  return editGroupParts(edits, borderStyleMembers(), (current, original) => {
    if (borderKey(current) === borderKey(original)) return current;
    const next = cn(
      splitClasses(current)
        .filter((token) => !isSurfaceBorderToken(token))
        .join(" "),
      splitClasses(original).filter(isSurfaceBorderToken).join(" ")
    );
    return tokenKey(splitClasses(next)) === tokenKey(splitClasses(original))
      ? original
      : next;
  });
}

export function typographyMembers(role: "heading" | "body"): GroupMember[] {
  if (role === "body") return globalStyleMembers();
  return SIMPLE_TARGETS.flatMap(({ component }) =>
    partsOf(component)
      .filter(
        ({ name, classes }) =>
          /^(Title|Heading|Legend)$/.test(name) &&
          !classes.split(/\s+/).includes("sr-only")
      )
      .map(({ name }) => ({ component, part: name }))
  );
}
