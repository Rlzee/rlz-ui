import { defineRegistryItems } from "@rlz/registry";

export const registryBaseComponents = defineRegistryItems("component", {
  backdrop: {
    name: "Backdrop",
    description: "A component that provides a backdrop effect.",
    path: "components/base/backdrop.tsx",
    destPath: "base",
    version: "1.0.0",
    dependencies: ["cn", "class-variance-authority"],
    registryDependencies: [],
    allowManualInstall: false,
  },
  "popup-arrow": {
    name: "Popup Arrow",
    description: "A component that provides a popup arrow.",
    path: "components/base/popup-arrow.tsx",
    destPath: "base",
    version: "1.0.0",
    dependencies: ["cn"],
    registryDependencies: [],
    allowManualInstall: false,
  },
  shortcut: {
    name: "Shortcut",
    description: "A component that provides a shortcut.",
    path: "components/base/shortcut.tsx",
    destPath: "base",
    version: "1.0.0",
    dependencies: ["cn"],
    registryDependencies: [],
    allowManualInstall: false,
  },
  "x-close": {
    name: "X Close",
    description: "A component that provides a close button.",
    path: "components/base/x-close.tsx",
    destPath: "base",
    version: "1.0.0",
    dependencies: ["cn"],
    registryDependencies: [],
    allowManualInstall: false,
  },
});
