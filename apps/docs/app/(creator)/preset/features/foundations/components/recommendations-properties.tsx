"use client";

import { useAtomValue, useSetAtom } from "jotai";

import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import { TypographyFontFields } from "./typography-font-fields";
import { IconLibSelect } from "@/components/icon-lib-select";

import { Label } from "@rlzee/ui/components/ui/label";
import type { IconLib } from "@rlzee/registry";

import {
  iconLibraryWarningsAtom,
  presetBuilderAtom,
  switchIconLibraryAtom,
} from "@creator/core/state/preset-builder";
import { iconLibraryOf } from "@creator/core/lib/icon-settings";

export function RecommendationsProperties() {
  const preset = useAtomValue(presetBuilderAtom);
  const switchLibrary = useSetAtom(switchIconLibraryAtom);
  const warnings = useAtomValue(iconLibraryWarningsAtom);
  const library = iconLibraryOf(preset);

  return (
    <section id="editor-recommendations" className="h-full">
      <div className="px-2 py-3 flex flex-col gap-2">
        <CollapsibleProperties name="TYPOGRAPHY" defaultOpen>
          <div className="px-2 py-1.5">
            <TypographyFontFields />
          </div>
        </CollapsibleProperties>

        <CollapsibleProperties name="ICON LIBRARY" defaultOpen>
          <div className="flex flex-col gap-2 px-2 py-1.5">
            <div className="flex items-center gap-3">
              <Label className="text-xs w-16 flex shrink-0 text-muted-foreground">
                Library
              </Label>

              <IconLibSelect
                value={library}
                defaultValue={library}
                onValueChange={(next) => {
                  if (typeof next === "string")
                    switchLibrary(next as IconLib);
                }}
              />
            </div>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Component icons and user overrides are converted to this library.
              Overrides with no verified equivalent are kept unchanged.
            </p>
            {warnings.map((warning, index) => (
              <p
                key={index}
                role="status"
                className="text-[11px] leading-snug text-warning"
              >
                {warning}
              </p>
            ))}
          </div>
        </CollapsibleProperties>
      </div>
    </section>
  );
}
