"use client";

import { Select, type SelectTriggerProps } from "@rlzee/ui/components/ui/select";

/** Friendly labels over technical values, using the design system's select. */
export function SimpleSelect({
  label,
  value,
  options,
  placeholder = "Current / mixed styles",
  disabled,
  size,
  onChange,
}: {
  label: string;
  value?: string;
  options: readonly (readonly [string, string])[];
  placeholder?: string;
  disabled?: boolean;
  size?: SelectTriggerProps["size"];
  onChange: (value: string) => void;
}) {
  const selected = options.find(([key]) => key === value);
  return (
    <Select
      value={selected ? value : null}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <Select.Trigger
        aria-label={label}
        size={size}
        className="w-full min-w-0"
      >
        <Select.Value>{selected?.[1] ?? placeholder}</Select.Value>
        <Select.Icon />
      </Select.Trigger>
      <Select.Content>
        <Select.List>
          {options.map(([key, text]) => (
            <Select.Item key={key} value={key}>
              <Select.ItemIndicator />
              <Select.ItemText>{text}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.List>
      </Select.Content>
    </Select>
  );
}
