"use client";

import type { PresetColorToken as ColorRow } from "@rlzee/registry";
import { memo } from "react";

import { ColorField } from "@creator/shared/components/color-field";

/**
 * One token, and both of its values at once. A preset decides what a color looks
 * like in the light scheme and what it looks like in the dark one: those are two
 * answers about the draft, not two states of the site, so the panel stopped asking
 * which scheme it was wearing to know which value to show. Each value is edited
 * with the shared ColorField - the swatch, the free value and the Tailwind picker.
 */
export const ColorRowItem = memo(function ColorRowItem({
  row,
  sectionId,
  onChange,
  onModeFocus,
}: {
  row: ColorRow;
  sectionId: string;
  onChange: (
    sectionId: string,
    cssVar: string,
    mode: "light" | "dark",
    value: string
  ) => void;
  onModeFocus?: (mode: "light" | "dark") => void;
}) {
  return (
    <div className="flex flex-col gap-1 rounded px-2 py-1.5">
      <span className="text-xs text-muted-foreground">{row.label}</span>

      <ColorField
        value={row.light.value}
        label="light"
        labelClassName="w-9 text-[11px] capitalize"
        ariaLabel={`light value of ${row.cssVar}`}
        onFocus={() => onModeFocus?.("light")}
        onChange={(value) => {
          onModeFocus?.("light");
          onChange(sectionId, row.cssVar, "light", value);
        }}
      />

      <ColorField
        value={row.dark.value}
        label="dark"
        labelClassName="w-9 text-[11px] capitalize"
        ariaLabel={`dark value of ${row.cssVar}`}
        onFocus={() => onModeFocus?.("dark")}
        onChange={(value) => {
          onModeFocus?.("dark");
          onChange(sectionId, row.cssVar, "dark", value);
        }}
      />
    </div>
  );
});
