"use client";

import { useAtom } from "jotai";

import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import { TypographyFontFields } from "./typography-font-fields";
import { IconLibSelect } from "@/components/icon-lib-select";

import { Label } from "@rlz/ui/components/ui/label";

import { presetBuilderAtom } from "@creator/core/state/preset-builder";

export function RecommendationsProperties() {
  const [preset, setPreset] = useAtom(presetBuilderAtom);

  const recommendations = preset.recommendations ?? {};

  return (
    <section id="editor-recommendations" className="h-full">
      <div className="px-2 py-3 flex flex-col gap-2">
        <CollapsibleProperties name="TYPOGRAPHY" defaultOpen>
          <div className="px-2 py-1.5">
            <TypographyFontFields />
          </div>
        </CollapsibleProperties>

        <CollapsibleProperties name="ICON LIBRARY" defaultOpen>
          <div className="flex items-center gap-3 px-2 py-1.5">
            <Label className="text-xs w-16 flex shrink-0 text-muted-foreground">
              Library
            </Label>

            <IconLibSelect
              value={recommendations.icons?.library}
              defaultValue={recommendations.icons?.library}
              onValueChange={(library) =>
                setPreset((current) => ({
                  ...current,
                  recommendations: {
                    ...current.recommendations,
                    icons: {
                      ...(current.recommendations?.icons ?? {}),
                      library,
                    },
                  },
                }))
              }
            />
          </div>
        </CollapsibleProperties>
      </div>
    </section>
  );
}
