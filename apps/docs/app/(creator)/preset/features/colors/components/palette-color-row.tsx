"use client";

import { Button } from "@rlzee/ui/components/ui/button";
import { Popover } from "@rlzee/ui/components/ui/popover";
import { Tooltip } from "@rlzee/ui/components/ui/tooltip";
import { Lock, LockOpen, TriangleAlert } from "lucide-react";
import type {
  paletteContrastIssues,
  PaletteMode,
} from "@creator/features/colors/lib/palette";
import { ColorField } from "@creator/shared/components/color-field";

export function PaletteColorRow({
  label,
  value,
  hex,
  mode,
  locked,
  onLockChange,
  onChange,
  issues = [],
  foreground,
}: {
  label: string;
  value: string;
  hex?: string;
  mode: PaletteMode;
  locked?: boolean;
  onLockChange?: (locked: boolean) => void;
  onChange: (value: string) => void;
  issues?: ReturnType<typeof paletteContrastIssues>;
  foreground?: { value: string; onChange: (value: string) => void };
}) {
  return (
    <div className="flex items-center gap-1">
      <Popover>
        <Popover.Trigger
          render={
            <Button
              variant="outline"
              aria-label={`Edit palette ${label.toLowerCase()}`}
              className="h-auto min-w-0 flex-1 justify-start gap-3 px-3 py-2"
            />
          }
        >
          <span
            className="size-8 shrink-0 rounded-md border"
            style={{ background: value }}
          />
          <span className="min-w-0 flex-1 text-left text-xs">{label}</span>
          <span className="text-[11px] text-muted-foreground">
            {hex ?? "Custom"}
          </span>
        </Popover.Trigger>
        <Popover.Content
          className="w-80 space-y-3 p-3"
          positionerProps={{ align: "end" }}
        >
          <Popover.Title>
            {label} · {mode}
          </Popover.Title>
          <ColorField
            value={value}
            ariaLabel={`Palette ${label.toLowerCase()} value`}
            onChange={onChange}
          />
          {foreground && (
            <ColorField
              label="Text"
              value={foreground.value}
              ariaLabel={`Palette ${label.toLowerCase()} text value`}
              onChange={foreground.onChange}
            />
          )}
          <p className="text-xs text-muted-foreground">
            {onLockChange
              ? "Locks preserve this color during generation, not manual edits. Use Tokens to style linked surfaces independently."
              : "Semantic colors are edited manually and preserved during palette generation."}
          </p>
        </Popover.Content>
      </Popover>
      {!!issues.length && (
        <Tooltip.Provider delay={200}>
          <Tooltip
            triggerRender={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Low contrast for ${label.toLowerCase()}`}
                className="shrink-0 text-warning"
              >
                <TriangleAlert className="size-4" />
              </Button>
            }
            popupContent={
              <div className="space-y-1">
                {issues.map((issue) => (
                  <p key={issue.label}>
                    {issue.label}: {issue.ratio.toFixed(1)}:1. Aim for 4.5:1 for
                    normal text.
                  </p>
                ))}
              </div>
            }
            popupProps={{
              variant: "outline",
              className: "max-w-60 whitespace-normal px-3 py-2 text-xs",
              positionerProps: { side: "left", sideOffset: 6 },
            }}
          />
        </Tooltip.Provider>
      )}
      {onLockChange && (
        <Button
          size="icon-sm"
          variant={locked ? "secondary" : "ghost"}
          className="shrink-0"
          aria-label={`${
            locked ? "Unlock" : "Lock"
          } ${label.toLowerCase()} (${mode})`}
          aria-pressed={!!locked}
          title={`Preserve ${label.toLowerCase()} during ${mode} palette generation`}
          onClick={() => onLockChange(!locked)}
        >
          {locked ? (
            <Lock className="size-3.5" />
          ) : (
            <LockOpen className="size-3.5 text-muted-foreground" />
          )}
        </Button>
      )}
    </div>
  );
}
