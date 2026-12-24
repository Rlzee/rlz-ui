/**
 * Icon libraries the Registry metadata can map between. Each library key is the
 * name used in a component's `icons[].libraries` record; the package is what
 * source imports are rewritten to when a component is installed with that
 * library selected.
 */
export const ICON_LIBS = {
  lucide: {
    package: "lucide-react",
  },
  tabler: {
    package: "@tabler/icons-react",
  },
} as const;

export type IconLib = keyof typeof ICON_LIBS;
