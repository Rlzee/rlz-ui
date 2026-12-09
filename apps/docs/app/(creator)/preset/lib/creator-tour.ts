export const CREATOR_TOUR_KEY = "rlz-creator-tour-v1";

export const CREATOR_TOUR_STEPS = [
  {
    target: "explorer",
    title: "Choose what to customize",
    description: "Start with a foundation such as Colors or Base. The explorer shows components you have added or modified. Use Add component to browse and search the full catalogue.",
  },
  {
    target: "properties",
    title: "Make the preset yours",
    description: "Edit the selected item's properties here. Foundations define shared styles; component settings let you fine-tune individual components.",
  },
  {
    target: "preview",
    title: "See your changes live",
    description: "Preview shows the selected foundation or component. Changes appear automatically. You can switch themes with D, open a separate preview, or use full screen.",
  },
  {
    target: "history",
    title: "Experiment with confidence",
    description: "Use Add → History to inspect and restore earlier versions, or Add → Diff to review changes. Undo and Redo are also available in the top bar.",
  },
  {
    target: "export",
    title: "Take your preset with you",
    description: "Preset lets you inspect, import and export JSON. CSS shows the generated styles. Install explains how to use your preset in a project. Your draft is saved locally in this browser.",
  },
] as const;
