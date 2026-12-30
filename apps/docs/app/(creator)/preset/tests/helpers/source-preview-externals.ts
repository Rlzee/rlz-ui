// Synchronous dependency host for Node/SSR runtime fixtures only.
// The browser uses features/live-preview/lib/source-preview/load-externals.ts instead.
import * as React from "react";
import * as JSXRuntime from "react/jsx-runtime";
import * as ReactDOM from "react-dom";
import * as BaseUI from "@base-ui/react";
import * as CVA from "class-variance-authority";
import * as Icons from "lucide-react";
import * as TablerIcons from "@tabler/icons-react";
import Link from "next/link";
import { Recharts } from "@rlzee/ui/components/ui/chart";
import { cn } from "@rlzee/ui/lib/cn";
import type { SourcePreviewBundle } from "@creator/features/live-preview/lib/source-preview/types";

export function sourcePreviewExternals(bundle: SourcePreviewBundle) {
  const dependencies: Record<string, unknown> = {
    react: React,
    "react/jsx-runtime": JSXRuntime,
    "react-dom": ReactDOM,
    "class-variance-authority": CVA,
    cn: { cn },
    "lucide-react": Icons,
    "@tabler/icons-react": TablerIcons,
    "next/link": { __esModule: true, default: Link },
    recharts: Recharts,
  };
  for (const module of Object.values(bundle.modules))
    for (const target of Object.values(module.imports))
      if (target.startsWith("external:@base-ui/react/"))
        dependencies[target.slice("external:".length)] = BaseUI;
  return dependencies;
}
