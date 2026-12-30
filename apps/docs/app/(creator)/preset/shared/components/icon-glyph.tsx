"use client";

import * as React from "react";
import { cn } from "@rlzee/ui/lib/cn";
import type { IconLib } from "@rlzee/registry";
import { loadIconComponent } from "@creator/shared/lib/icon-runtime";

type IconComponent = React.ElementType<{
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}>;

/** Small async glyph used by the generic icon properties panel. */
export function IconGlyph({
  library,
  exportName,
  className,
}: {
  library: IconLib;
  exportName?: string;
  className?: string;
}) {
  const key = exportName ? `${library}:${exportName}` : "";
  const [loaded, setLoaded] = React.useState<{
    key: string;
    Component: IconComponent;
  } | null>(null);

  React.useEffect(() => {
    if (!exportName) return;
    let active = true;
    loadIconComponent(library, exportName)
      .then((component) => {
        if (!active) return;
        if (
          typeof component === "function" ||
          (typeof component === "object" && component !== null)
        )
          setLoaded({ key, Component: component as IconComponent });
      })
      .catch(() => {
        if (active) setLoaded(null);
      });
    return () => {
      active = false;
    };
  }, [key, library, exportName]);

  if (!exportName)
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-xs border border-dashed text-[9px] text-muted-foreground",
          className
        )}
      >
        ?
      </span>
    );

  const Component = loaded?.key === key ? loaded.Component : null;
  if (!Component)
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-xs bg-muted text-[9px] text-muted-foreground",
          className
        )}
      >
        {exportName.slice(0, 1)}
      </span>
    );
  return <Component aria-hidden="true" className={cn("size-4 shrink-0", className)} />;
}
