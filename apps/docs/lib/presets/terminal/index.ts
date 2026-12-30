import type { RegistryPreset } from "@rlzee/registry";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { terminalColors } from "./colors";
import { terminalComponentStyles } from "./components";

export const terminalPreset: RegistryPreset = structuredClone(defaultPreset);

Object.assign(terminalPreset, {
  id: "showcase-terminal",
  name: "Terminal",
  description:
    "A phosphor-green command center with amber readouts, monospace typography, square controls and glowing window frames.",
  colors: structuredClone(terminalColors),
});

terminalPreset.base.layout.radius = 0;
terminalPreset.base.typography.letterSpacing = 0.025;
terminalPreset.base.shadows = {
  color: "var(--primary)",
  opacity: 0.15,
  blur: 12,
  spread: 0,
  offsetX: 0,
  offsetY: 0,
};
terminalPreset.recommendations = {
  ...terminalPreset.recommendations,
  typography: {
    fontSans: '"Courier New", monospace',
    fontHeading: '"Courier New", monospace',
    fontMono: '"Courier New", monospace',
  },
};
terminalPreset.base.utilities = {
  ...terminalPreset.base.utilities,
  "ui-title": "font-mono text-sm font-bold uppercase tracking-widest text-primary",
  "ui-description": "font-mono text-xs leading-relaxed text-muted-foreground",
  "state-focus-ring": "outline-none border-ring ring-2 ring-ring/50 ring-offset-2 ring-offset-background",
};
terminalPreset.components = terminalComponentStyles;
