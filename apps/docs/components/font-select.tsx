"use client";

import * as React from "react";
import { GOOGLE_FONTS } from "@rlzee/fonts";
import { Combobox } from "@rlzee/ui/components/ui/combobox";

type FontSelectProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (font: string) => void;
  inputId?: string;
  ariaLabel?: string;
};

export function FontSelect({
  value,
  defaultValue,
  onValueChange,
  inputId,
  ariaLabel,
  ...props
}: FontSelectProps) {
  const [query, setQuery] = React.useState("");

  const filteredFonts = React.useMemo(() => {
    if (!query) {
      return GOOGLE_FONTS.slice(0, 200);
    }

    return GOOGLE_FONTS.filter((font) =>
      font.family.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 200);
  }, [query]);

  const items = React.useMemo(
    () => filteredFonts.map((font) => font.family),
    [filteredFonts]
  );

  return (
    <Combobox
      items={items}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(font) => {
        if (font) {
          onValueChange?.(font);
        }
      }}
      {...props}
    >
      <Combobox.Field
        id={inputId}
        aria-label={ariaLabel}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          setQuery(e.target.value)
        }
        className="w-full"
      />

      <Combobox.Content
        positionerProps={{
          className: "z-60",
        }}
      >
        <Combobox.Empty>No font found.</Combobox.Empty>

        <Combobox.List>
          <Combobox.Group>
            {filteredFonts.map((font) => (
              <Combobox.Item key={font.family} value={font.family}>
                <Combobox.ItemIndicator />
                <Combobox.ItemText className="grid min-w-0 gap-0.5 pr-3">
                  <span>{font.family}</span>

                  <span className="text-muted-foreground">{font.category}</span>
                </Combobox.ItemText>
              </Combobox.Item>
            ))}
          </Combobox.Group>
        </Combobox.List>
      </Combobox.Content>
    </Combobox>
  );
}
