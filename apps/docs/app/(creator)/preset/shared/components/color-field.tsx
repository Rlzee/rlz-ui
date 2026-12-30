"use client";

import * as React from "react";

import { Button } from "@rlzee/ui/components/ui/button";
import { Input } from "@rlzee/ui/components/ui/input";
import { Popover } from "@rlzee/ui/components/ui/popover";
import { Textarea } from "@rlzee/ui/components/ui/textarea";
import { cn } from "@rlzee/ui/lib/cn";

import { TailwindColorsSelector } from "@/components/tailwind-colors-selector";

function stripColorTerminator(value: string) {
  return value.replace(/;\s*$/, "");
}

/**
 * One color the Creator can set: the swatch it currently reads as, a free text
 * value, and the Tailwind picker that offers named colors for it. The Colors panel
 * repeats this trio per scheme and the Shadows form uses it for the box's own
 * color, so it lives here once instead of being copied into both. The value is a
 * single color string, in and out.
 */
export function ColorField({
  value,
  onChange,
  label,
  labelClassName,
  ariaLabel,
  className,
  onFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  /** the name shown in the fixed left column; omit it to drop the column */
  label?: React.ReactNode;
  /** overrides the label column's default width and size */
  labelClassName?: string;
  ariaLabel?: string;
  /** extra classes on the row, e.g. the padding a section adds */
  className?: string;
  onFocus?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const descriptionId = React.useId();
  // Accept a pasted CSS value, including an optional declaration terminator.
  const customValue = stripColorTerminator(draft.trim()).trim();
  const valid =
    customValue.length > 0 &&
    typeof CSS !== "undefined" &&
    CSS.supports("color", customValue);

  function applyCustomColor() {
    if (!valid) return;
    onChange(customValue);
    setOpen(false);
  }

  return (
    <div
      className={cn("flex items-center gap-2", className)}
      onFocusCapture={onFocus}
    >
      {label !== undefined && (
        <span
          className={cn(
            "w-16 shrink-0 text-xs text-muted-foreground",
            labelClassName
          )}
        >
          {label}
        </span>
      )}

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) setDraft(value);
          setOpen(nextOpen);
        }}
      >
        <Popover.Trigger
          aria-label={`Edit custom CSS color${
            ariaLabel ? `: ${ariaLabel}` : ""
          }`}
          title="Edit custom CSS color"
          className="size-5 shrink-0 cursor-pointer rounded-sm border outline-none focus-visible:state-focus-ring"
          style={{ background: stripColorTerminator(value) }}
        />
        <Popover.Content
          className="w-80 max-w-[calc(100vw-2rem)] space-y-3 p-3"
          positionerProps={{ align: "start" }}
        >
          <Popover.Header>
            <Popover.Title>Custom CSS color</Popover.Title>
            <Popover.Description>
              Enter a color, CSS variable or color-mix() expression.
            </Popover.Description>
          </Popover.Header>

          <Textarea
            aria-label="Custom CSS color value"
            aria-describedby={descriptionId}
            aria-invalid={!valid}
            value={draft}
            spellCheck={false}
            className="min-h-24 resize-y font-mono text-xs"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                applyCustomColor();
              }
            }}
          />

          <Button
            variant="ghost"
            size="sm"
            className="h-auto w-full justify-start whitespace-normal text-left font-mono text-xs"
            onClick={() =>
              setDraft(
                "color-mix(in srgb, var(--background) 98%, var(--color-white))"
              )
            }
          >
            Use color-mix example
          </Button>

          <div className="flex items-center gap-2">
            <div
              aria-hidden="true"
              className="size-8 shrink-0 rounded-sm border"
              style={{ background: valid ? customValue : undefined }}
            />
            <p id={descriptionId} className="text-xs text-muted-foreground">
              {valid
                ? "Preview · CSS variables use the current theme."
                : "Enter a valid CSS color value."}
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Popover.Close render={<Button variant="ghost" size="sm" />}>
              Cancel
            </Popover.Close>
            <Button size="sm" disabled={!valid} onClick={applyCustomColor}>
              Apply
            </Button>
          </div>
        </Popover.Content>
      </Popover>

      <Input
        value={value}
        spellCheck={false}
        aria-label={ariaLabel}
        title={value}
        onChange={(event) => onChange(stripColorTerminator(event.target.value))}
        className="h-7 min-w-0 flex-1 truncate font-mono text-xs"
      />

      <TailwindColorsSelector value={value} onChange={onChange} />
    </div>
  );
}
