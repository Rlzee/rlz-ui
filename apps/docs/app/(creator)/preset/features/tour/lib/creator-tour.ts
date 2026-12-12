export const CREATOR_TOUR_KEY = "rlz-creator-tour-v1";

export type CreatorTourMode = "simple" | "advanced";
export type SimpleEditorTab = "design" | "colors" | "components" | "info";
export type CreatorTourStep = {
  target: string;
  /** Steps in the same region share one stable spotlight and popup position. */
  anchor?: string;
  title: string;
  description: string;
  simpleTab?: SimpleEditorTab;
};

// Keep the existing key for returning advanced users; Simple is a separate tour.
export const CREATOR_TOUR_KEYS = {
  advanced: CREATOR_TOUR_KEY,
  simple: "rlz-creator-tour-simple-v1",
} as const;

export const CREATOR_TOUR_STEPS = [
  {
    target: "explorer",
    title: "Choose what to customize",
    description:
      "Start with a foundation such as Colors or Base. The explorer shows components you have added or modified. Use Add component to browse and search the full catalogue.",
  },
  {
    target: "properties",
    title: "Make the preset yours",
    description:
      "Edit the selected item's properties here. Foundations define shared styles; component settings let you fine-tune individual components.",
  },
  {
    target: "preview",
    title: "See your changes live",
    description:
      "Use Preview to see the selected foundation or component. Changes appear automatically. You can switch themes with D or open a separate preview.",
  },
  {
    target: "history",
    title: "Experiment with confidence",
    description:
      "Use Add → History to inspect and restore earlier versions, or Add → Diff to review changes. Undo and Redo are also available in the top bar.",
  },
  {
    target: "export",
    title: "Take your preset with you",
    description:
      "Preset lets you inspect, import and export JSON. CSS shows the generated styles. Install explains how to use your preset in a project. Your draft is saved locally in this browser.",
  },
] as const;

export const CREATOR_SIMPLE_TOUR_STEPS = [
  {
    target: "simple-colors",
    anchor: "simple-properties",
    simpleTab: "colors",
    title: "Build your palette",
    description:
      "Palette follows the preview theme by default. Choose a harmony, lock colors you want to keep, then generate. Small warnings point out low text contrast. Semantic colors and the full Tokens editor remain available for precise changes.",
  },
  {
    target: "simple-design",
    anchor: "simple-properties",
    simpleTab: "design",
    title: "Set your design direction",
    description:
      "With your palette in place, adjust spacing, geometry, borders and typography. Each setting has its own reset, and the header resets the active category after confirmation.",
  },
  {
    target: "simple-components",
    anchor: "simple-properties",
    simpleTab: "components",
    title: "Customize components together",
    description:
      "Select one component or a family, apply a Quick style, then refine individual properties. Custom reveals exact values. Incompatible dimensions are hidden, and one selected component gives access to its parts.",
  },
  {
    target: "simple-info",
    anchor: "simple-properties",
    simpleTab: "info",
    title: "Name your preset",
    description:
      "Set the name and description included in your export. Read-only registry information stays under Technical details.",
  },
  {
    target: "preview",
    title: "Try your design in context",
    description:
      "Use Preview to try the homepage gallery, a specific example or individual components. Your current design stays in place when you switch examples. Use the theme switcher to check light and dark.",
  },
  {
    target: "history",
    title: "Experiment with confidence",
    description:
      "Quick styles and generated palettes can be undone in one action. Use Add → History to restore versions or Add → Diff to review changes.",
  },
  {
    target: "export",
    title: "Take your preset with you",
    description:
      "Export your preset as JSON or CSS, or open Install to use it in a project. Your local draft is shared between Simple and Advanced, so you can switch modes without losing edits.",
  },
] as const satisfies readonly CreatorTourStep[];

export function creatorTourSteps(
  mode: CreatorTourMode
): readonly CreatorTourStep[] {
  return mode === "simple" ? CREATOR_SIMPLE_TOUR_STEPS : CREATOR_TOUR_STEPS;
}
