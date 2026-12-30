"use client";

import * as React from "react";
import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import { Label } from "@rlzee/ui/components/ui/label";
import { Minus, Plus } from "lucide-react";
import { cn } from "cn";
import { Group, GroupSeparator, type GroupProps } from "./group";

export const NumberFieldContext = React.createContext<{
  fieldId: string;
} | null>(null);

function NumberFieldRoot({
  id,
  className,
  ...props
}: NumberFieldPrimitive.Root.Props) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <NumberFieldContext.Provider value={{ fieldId }}>
      <NumberFieldPrimitive.Root
        id={fieldId}
        data-slot="number-field"
        className={cn(
          "group/number-field flex flex-col items-start gap-1.5",
          className
        )}
        {...props}
      />
    </NumberFieldContext.Provider>
  );
}

function NumberFieldScrubArea({
  className,
  ...props
}: NumberFieldPrimitive.ScrubArea.Props) {
  return (
    <NumberFieldPrimitive.ScrubArea
      data-slot="number-field-scrub-area"
      className={cn("cursor-ew-resize", className)}
      {...props}
    />
  );
}

type NumberFieldScrubAreaCursorProps =
  NumberFieldPrimitive.ScrubAreaCursor.Props & {
    cursor?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  };

function NumberFieldScrubAreaCursor({
  children,
  cursor: Cursor = CursorGrowIcon,
  ...props
}: NumberFieldScrubAreaCursorProps) {
  return (
    <NumberFieldPrimitive.ScrubAreaCursor
      data-slot="number-field-scrub-area-cursor"
      {...props}
    >
      {children ?? <Cursor className="size-4" aria-hidden="true" />}
    </NumberFieldPrimitive.ScrubAreaCursor>
  );
}

type NumberFieldScrubLabelProps = NumberFieldPrimitive.ScrubArea.Props & {
  label: React.ReactNode;
  scrubAreaCursor?: boolean;
  labelProps?: React.ComponentProps<typeof Label>;
  cursorProps?: NumberFieldScrubAreaCursorProps;
};

function NumberFieldScrubLabel({
  label,
  scrubAreaCursor = true,
  labelProps,
  cursorProps,
  ...props
}: NumberFieldScrubLabelProps) {
  const context = React.useContext(NumberFieldContext);

  if (!context) {
    throw new Error("NumberFieldScrubLabel must be used within NumberField.");
  }

  return (
    <NumberFieldScrubArea {...props}>
      <Label
        htmlFor={context.fieldId}
        {...labelProps}
        className={cn(
          "cursor-ew-resize group-data-disabled/number-field:state-disabled",
          labelProps?.className
        )}
      >
        {label}
      </Label>

      {scrubAreaCursor && <NumberFieldScrubAreaCursor {...cursorProps} />}
    </NumberFieldScrubArea>
  );
}

function CursorGrowIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      fill="black"
      height="14"
      stroke="white"
      viewBox="0 0 26 14"
      width="26"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path d="M19.5 5.5L6.49737 5.51844V2L1 6.9999L6.5 12L6.49737 8.5L19.5 8.5V12L25 6.9999L19.5 2V5.5Z" />
    </svg>
  );
}

type NumberFieldGroupProps = NumberFieldPrimitive.Group.Props &
  Pick<GroupProps, "attached" | "orientation">;

function NumberFieldGroup({
  className,
  attached = true,
  orientation = "horizontal",
  ...props
}: NumberFieldGroupProps) {
  return (
    <NumberFieldPrimitive.Group
      render={<Group attached={attached} orientation={orientation} />}
      className={cn(
        "data-disabled:state-disabled",
        "has-data-[slot=group-separator]:**:data-[slot=number-field-input]:bg-background",
        className
      )}
      {...props}
    />
  );
}

const stepperClassName = cn(
  "flex h-9 px-3 items-center justify-center rounded-md border bg-secondary bg-clip-padding text-secondary-foreground select-none",
  "hover:bg-accent/70 active:bg-accent/70",
  "outline-none focus-visible:z-1 focus-visible:state-focus-ring",
  "data-disabled:[&_svg]:opacity-50 data-disabled:cursor-not-allowed",
  "group-data-disabled/number-field:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  "[&_svg:not([class*='size-'])]:size-4"
);

type NumberFieldDecrementProps = NumberFieldPrimitive.Decrement.Props & {
  icon?: React.ReactNode;
};

function NumberFieldDecrement({
  children,
  className,
  icon,
  ...props
}: NumberFieldDecrementProps) {
  return (
    <NumberFieldPrimitive.Decrement
      data-slot="number-field-decrement"
      className={cn(stepperClassName, className)}
      {...props}
    >
      {children ?? icon ?? <Minus aria-hidden="true" />}
    </NumberFieldPrimitive.Decrement>
  );
}

type NumberFieldIncrementProps = NumberFieldPrimitive.Increment.Props & {
  icon?: React.ReactNode;
};

function NumberFieldIncrement({
  children,
  className,
  icon,
  ...props
}: NumberFieldIncrementProps) {
  return (
    <NumberFieldPrimitive.Increment
      data-slot="number-field-increment"
      className={cn(stepperClassName, className)}
      {...props}
    >
      {children ?? icon ?? <Plus aria-hidden="true" />}
    </NumberFieldPrimitive.Increment>
  );
}

function NumberFieldInput({
  className,
  ...props
}: NumberFieldPrimitive.Input.Props) {
  return (
    <NumberFieldPrimitive.Input
      data-slot="number-field-input"
      className={cn(
        "bg-secondary h-9 w-24 min-w-0 rounded-md border text-center text-sm text-secondary-foreground tabular-nums",
        "outline-none focus:z-1 focus-visible:state-focus-ring",
        "aria-invalid:state-invalid",
        "disabled:state-disabled",
        className
      )}
      {...props}
    />
  );
}

const NumberFieldExports = Object.assign(NumberFieldRoot, {
  ScrubArea: NumberFieldScrubArea,
  ScrubAreaCursor: NumberFieldScrubAreaCursor,
  ScrubLabel: NumberFieldScrubLabel,
  Group: NumberFieldGroup,
  Separator: GroupSeparator,
  Decrement: NumberFieldDecrement,
  Increment: NumberFieldIncrement,
  Input: NumberFieldInput,
});

export {
  NumberFieldExports as NumberField,
  NumberFieldScrubArea,
  NumberFieldScrubAreaCursor,
  NumberFieldScrubLabel,
  NumberFieldGroup,
  GroupSeparator as NumberFieldSeparator,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  type NumberFieldScrubAreaCursorProps,
  type NumberFieldScrubLabelProps,
  type NumberFieldGroupProps,
  type NumberFieldDecrementProps,
  type NumberFieldIncrementProps,
};
