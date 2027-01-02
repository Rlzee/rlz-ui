// Browser dependency host: keep optional dependencies behind their loaders.
import * as React from "react";
import * as JSXRuntime from "react/jsx-runtime";
import * as ReactDOM from "react-dom";
import * as CVA from "class-variance-authority";
import Link from "next/link";
import { cn } from "@rlzee/ui/lib/cn";
import { ICON_LIBS, type IconLib } from "@rlzee/registry";
import { loadIconComponent } from "@creator/shared/lib/icon-runtime";
import type { SourcePreviewBundle } from "./types";

const loaders: Record<string, () => Promise<unknown>> = {
  recharts: () => import("@rlzee/ui/components/ui/chart").then((m) => m.Recharts),
  "@base-ui/react/accordion": () => import("@base-ui/react/accordion"),
  "@base-ui/react/alert-dialog": () => import("@base-ui/react/alert-dialog"),
  "@base-ui/react/autocomplete": () => import("@base-ui/react/autocomplete"),
  "@base-ui/react/avatar": () => import("@base-ui/react/avatar"),
  "@base-ui/react/checkbox": () => import("@base-ui/react/checkbox"),
  "@base-ui/react/checkbox-group": () => import("@base-ui/react/checkbox-group"),
  "@base-ui/react/collapsible": () => import("@base-ui/react/collapsible"),
  "@base-ui/react/combobox": () => import("@base-ui/react/combobox"),
  "@base-ui/react/context-menu": () => import("@base-ui/react/context-menu"),
  "@base-ui/react/dialog": () => import("@base-ui/react/dialog"),
  "@base-ui/react/drawer": () => import("@base-ui/react/drawer"),
  "@base-ui/react/field": () => import("@base-ui/react/field"),
  "@base-ui/react/fieldset": () => import("@base-ui/react/fieldset"),
  "@base-ui/react/form": () => import("@base-ui/react/form"),
  "@base-ui/react/input": () => import("@base-ui/react/input"),
  "@base-ui/react/listbox": () => import("@base-ui/react/listbox"),
  "@base-ui/react/menu": () => import("@base-ui/react/menu"),
  "@base-ui/react/menubar": () => import("@base-ui/react/menubar"),
  "@base-ui/react/merge-props": () => import("@base-ui/react/merge-props"),
  "@base-ui/react/meter": () => import("@base-ui/react/meter"),
  "@base-ui/react/navigation-menu": () => import("@base-ui/react/navigation-menu"),
  "@base-ui/react/number-field": () => import("@base-ui/react/number-field"),
  "@base-ui/react/otp-field": () => import("@base-ui/react/otp-field"),
  "@base-ui/react/popover": () => import("@base-ui/react/popover"),
  "@base-ui/react/preview-card": () => import("@base-ui/react/preview-card"),
  "@base-ui/react/progress": () => import("@base-ui/react/progress"),
  "@base-ui/react/radio": () => import("@base-ui/react/radio"),
  "@base-ui/react/radio-group": () => import("@base-ui/react/radio-group"),
  "@base-ui/react/scroll-area": () => import("@base-ui/react/scroll-area"),
  "@base-ui/react/select": () => import("@base-ui/react/select"),
  "@base-ui/react/separator": () => import("@base-ui/react/separator"),
  "@base-ui/react/slider": () => import("@base-ui/react/slider"),
  "@base-ui/react/switch": () => import("@base-ui/react/switch"),
  "@base-ui/react/tabs": () => import("@base-ui/react/tabs"),
  "@base-ui/react/toast": () => import("@base-ui/react/toast"),
  "@base-ui/react/toggle": () => import("@base-ui/react/toggle"),
  "@base-ui/react/toggle-group": () => import("@base-ui/react/toggle-group"),
  "@base-ui/react/toolbar": () => import("@base-ui/react/toolbar"),
  "@base-ui/react/tooltip": () => import("@base-ui/react/tooltip"),
  "@base-ui/react/use-render": () => import("@base-ui/react/use-render"),
};
const loaded = new Map<string, Promise<unknown>>();

const iconLibByPackage = new Map<string, IconLib>(
  (Object.entries(ICON_LIBS) as [IconLib, { package: string }][]).map(
    ([library, meta]) => [meta.package, library]
  )
);
let baseLucideIcons: Promise<typeof import("./icons")> | undefined;
const loadBaseLucideIcons = () =>
  (baseLucideIcons ??= import("./icons"));
const loadedIconPackages = new Map<string, Promise<Record<string, unknown>>>();

function loadIconPackage(
  library: IconLib,
  exportNames: string[]
): Promise<Record<string, unknown>> {
  const sorted = [...new Set(exportNames)].sort();
  const cacheKey = `${library}:${sorted.join(",")}`;
  let load = loadedIconPackages.get(cacheKey);
  if (!load) {
    load = (async () => {
      if (library === "lucide") {
        const base = await loadBaseLucideIcons();
        const missing = sorted.filter((name) => !Object.hasOwn(base, name));
        if (missing.length === 0)
          return base as unknown as Record<string, unknown>;
        const result: Record<string, unknown> = { ...base };
        await Promise.all(
          missing.map(async (name) => {
            result[name] = await loadIconComponent(library, name);
          })
        );
        return result;
      }
      const result: Record<string, unknown> = {};
      await Promise.all(
        sorted.map(async (name) => {
          result[name] = await loadIconComponent(library, name);
        })
      );
      return result;
    })();
    loadedIconPackages.set(cacheKey, load);
    const current = load;
    void load.catch(() => {
      if (loadedIconPackages.get(cacheKey) === current)
        loadedIconPackages.delete(cacheKey);
    });
  }
  return load;
}

/** Reuse native identities, but load only the dependencies this canvas needs. */
export async function sourcePreviewExternals(bundle: SourcePreviewBundle) {
  const dependencies: Record<string, unknown> = {
    react: React,
    "react/jsx-runtime": JSXRuntime,
    "react-dom": ReactDOM,
    "class-variance-authority": CVA,
    cn: { cn },
    "next/link": { __esModule: true, default: Link },
  };
  const names = new Set(Object.values(bundle.modules).flatMap((module) =>
    Object.values(module.imports).filter((target) => target.startsWith("external:"))
      .map((target) => target.slice("external:".length))
  ));
  await Promise.all([...names].map(async (name) => {
    if (Object.hasOwn(dependencies, name)) return;
    const iconLibrary = iconLibByPackage.get(name);
    if (iconLibrary) {
      dependencies[name] = await loadIconPackage(
        iconLibrary,
        bundle.iconExports?.[name] ?? []
      );
      return;
    }
    if (!Object.hasOwn(loaders, name)) throw new Error(`Unavailable preview dependency: ${name}`);
    let promise = loaded.get(name);
    if (!promise) {
      promise = loaders[name]!();
      loaded.set(name, promise);
      const current = promise;
      void promise.catch(() => {
        if (loaded.get(name) === current) loaded.delete(name);
      });
    }
    dependencies[name] = await promise;
  }));
  return dependencies;
}
