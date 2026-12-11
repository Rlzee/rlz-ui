"use client";

import { useId } from "react";
import { useAtom } from "jotai";
import { Field } from "@rlz/ui/components/ui/field";
import { Button } from "@rlz/ui/components/ui/button";
import { RotateCcw } from "lucide-react";
import { FontSelect } from "@/components/font-select";
import { presetBuilderAtom } from "@creator/core/state/preset-builder";
import { writeCssValue } from "@creator/core/lib/preset-css";
import { EditorHelp } from "@creator/shared/components/visual-choices";

const fontFields = [
  {
    key: "fontHeading",
    label: "Headings font",
    description: "Titles and headings that use the heading font.",
  },
  {
    key: "fontSans",
    label: "Body font",
    description: "The default typeface for your interface.",
  },
  {
    key: "fontMono",
    label: "Code font",
    description: "Code and monospaced text.",
  },
] as const;

/** Both editing modes write the same exported typography recommendations. */
export function TypographyFontFields({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [preset, setPreset] = useAtom(presetBuilderAtom);
  const id = useId();
  return (
    <div className="space-y-4">
      {fontFields.map(({ key, label, description }) => (
        <Field key={key}>
          <div className="flex items-center justify-between gap-2">
            <Field.Label htmlFor={`${id}-${key}`} className="text-xs">
              {label}
            </Field.Label>
            {compact && <EditorHelp text={description} />}
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Clear ${label.toLowerCase()}`}
              title="Use the design system default"
              disabled={!preset.recommendations?.typography?.[key]}
              onClick={() =>
                setPreset((current) =>
                  writeCssValue(current, { kind: "font", key }, "")
                )
              }
            >
              <RotateCcw className="size-3" />
            </Button>
          </div>
          <FontSelect
            inputId={`${id}-${key}`}
            ariaLabel={label}
            value={preset.recommendations?.typography?.[key] ?? ""}
            onValueChange={(font) =>
              setPreset((current) =>
                writeCssValue(current, { kind: "font", key }, font)
              )
            }
          />
          {!compact && <Field.Description>{description}</Field.Description>}
        </Field>
      ))}
      {!compact && (
        <p className="text-xs text-muted-foreground">
          Font choices are included in your export. The preview loads selected
          Google Fonts and requires an internet connection.
        </p>
      )}
    </div>
  );
}
