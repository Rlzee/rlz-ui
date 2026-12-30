"use client";

import type { ReactNode } from "react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Tooltip } from "@rlzee/ui/components/ui/tooltip";
import { CircleHelp, RotateCcw } from "lucide-react";

export function VisualChoices({
  label,
  value,
  options,
  onChange,
  disabled,
  columns,
  action = false,
}: {
  label: string;
  value?: string;
  options: readonly { value: string; label: string; preview?: ReactNode }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  columns?: 2 | 3 | 4;
  action?: boolean;
}) {
  const count =
    columns ?? (options.length === 2 || options.length === 4 ? 2 : 3);
  return (
    <div
      role="group"
      aria-label={label}
      className={`grid gap-1.5 ${
        count === 4
          ? "grid-cols-4"
          : count === 2
          ? "grid-cols-2"
          : "grid-cols-3"
      }`}
    >
      {options.map((option) => (
        <Button
          key={option.value}
          size="sm"
          variant={value === option.value ? "secondary" : "outline"}
          aria-pressed={action ? undefined : value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={`min-w-0 px-1.5 text-[11px] whitespace-normal ${
            option.preview
              ? "h-auto flex-col gap-2 py-2"
              : "h-auto min-h-8 py-1.5"
          }`}
        >
          {option.preview && (
            <span
              aria-hidden="true"
              className="flex h-7 items-center justify-center"
            >
              {option.preview}
            </span>
          )}
          {option.label}
        </Button>
      ))}
    </div>
  );
}

export function EditorHelp({ text }: { text: string }) {
  return (
    <Tooltip.Provider delay={350} closeDelay={100}>
      <Tooltip
        triggerRender={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={text}
            className="size-6 shrink-0 text-muted-foreground"
          >
            <CircleHelp className="size-3.5" />
          </Button>
        }
        popupContent={text}
        arrow={false}
        popupProps={{
          variant: "outline",
          className:
            "max-w-60 whitespace-normal break-words px-3 py-2 text-xs leading-relaxed",
          positionerProps: {
            side: "bottom",
            align: "end",
            sideOffset: 6,
            collisionPadding: 8,
          },
        }}
      />
    </Tooltip.Provider>
  );
}

/** Match EditorHelp's footprint so paired field actions stay aligned. */
export function EditorReset({
  label,
  title,
  disabled,
  onClick,
}: {
  label: string;
  title?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="size-6 shrink-0 text-muted-foreground"
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={onClick}
    >
      <RotateCcw className="size-3.5" />
    </Button>
  );
}
