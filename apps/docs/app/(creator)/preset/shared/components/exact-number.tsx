"use client";

import { NumberField } from "@rlzee/ui/components/ui/number-field";

export function ExactNumber({
  label,
  value,
  unit,
  onChange,
  ...props
}: {
  label: string;
  value: number | null;
  unit: string;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <NumberField
        value={value}
        {...props}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <NumberField.Group className="w-32">
          <NumberField.Decrement
            aria-label={`Decrease ${label.toLowerCase()}`}
            className="h-8 px-1.5"
          />
          <NumberField.Input
            aria-label={label}
            placeholder="Custom"
            className="h-8 min-w-0 px-1 text-xs"
          />
          <NumberField.Increment
            aria-label={`Increase ${label.toLowerCase()}`}
            className="h-8 px-1.5"
          />
        </NumberField.Group>
      </NumberField>
      <span className="w-4 text-xs text-muted-foreground">{unit}</span>
    </div>
  );
}
