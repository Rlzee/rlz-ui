"use client";

import * as React from "react";

import type { VariantOption } from "@creator/core/lib/component-edits";
import type { VariantClassSection } from "@creator/core/lib/variant-classes";

import { Button } from "@rlzee/ui/components/ui/button";
import { Input } from "@rlzee/ui/components/ui/input";
import { Checkbox } from "@rlzee/ui/components/ui/checkbox";
import { cn } from "@rlzee/ui/lib/cn";

import { Code, X } from "lucide-react";

import { ClassesField } from "@creator/shared/components/classes-field";

/**
 * Row = inline-editable name + one class editor per styled part + delete.
 * The row only edits a value; it never forces that value onto every example.
 * Fields commit on blur and cancel on Escape, so a
 * half-typed value never lands in the preset.
 */
export function VariantRow({
  component,
  option,
  isDefault,
  defaultLabel,
  onSetDefault,
  removable,
  open,
  sections,
  onToggleOpen,
  onRename,
  onRemove,
  onClasses,
}: {
  component?: string;
  option: VariantOption;
  isDefault: boolean;
  defaultLabel: string;
  onSetDefault: () => void;
  removable: boolean;
  open: boolean;
  sections: VariantClassSection[];
  onToggleOpen: () => void;
  onRename: (from: string, to: string) => boolean;
  onRemove: () => void;
  onClasses: (
    value: string,
    classes: string,
    section: VariantClassSection
  ) => void;
}) {
  const { value } = option;
  // The icon is lit as soon as any part of the value was restyled.
  const overridden = sections.some((section) => section.override !== undefined);

  const [text, setText] = React.useState(value);

  // Keep the field in sync with the stored value when it changes elsewhere
  // (Reset, JSON import, another row).
  React.useEffect(() => setText(value), [value]);

  function commitName() {
    const next = text.trim();
    if (!onRename(value, next)) setText(value);
  }

  return (
    <div
      className={cn(
        "rounded transition-colors",
        open ? "bg-accent/70" : "hover:bg-accent/40"
      )}
    >
      <div className="flex items-center gap-0.5 pr-1.5 pl-3 py-1">
        <Checkbox
          checked={isDefault}
          aria-label={defaultLabel}
          title="Use this value when the component's prop is omitted"
          onCheckedChange={(checked) => {
            if (checked) onSetDefault();
          }}
          className="mr-2"
        />
        <Input
          variant="ghost"
          value={text}
          aria-label={`Rename ${value}`}
          onChange={(event) => setText(event.target.value)}
          onBlur={commitName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              setText(value);
              event.currentTarget.blur();
            }
          }}
          className="h-7 truncate font-mono text-xs"
        />

        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Classes of ${value}`}
          aria-expanded={open}
          // Opening the editor is not a way to apply the value.
          onClick={(event) => {
            event.stopPropagation();
            onToggleOpen();
          }}
          className={cn(
            "shrink-0",
            overridden
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Code />
        </Button>

        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Remove ${value}`}
          disabled={!removable}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className="text-muted-foreground hover:text-foreground"
        >
          <X />
        </Button>
      </div>

      {open && (
        <div className="flex flex-col gap-2.5 px-1.5 pb-2">
          {sections.map((section) => (
            <VariantClassField
              component={component}
              key={section.part ?? "self"}
              value={value}
              section={section}
              onClasses={onClasses}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The classes one section of a value carries: a part of a compound component, or
 * the whole component when the axis has no parts. Editing it stores an override on
 * that value; writing the built-in classes back removes it.
 */
function VariantClassField({
  component,
  value,
  section,
  onClasses,
}: {
  component?: string;
  value: string;
  section: VariantClassSection;
  onClasses: (
    value: string,
    classes: string,
    section: VariantClassSection
  ) => void;
}) {
  return (
    <ClassesField
      target={{
        component,
        subject: value,
        part: section.part,
        builtIn: section.builtIn,
        override: section.override,
      }}
      onClasses={(classes) => onClasses(value, classes, section)}
    />
  );
}
