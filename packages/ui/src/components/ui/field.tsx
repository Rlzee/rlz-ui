"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Label } from "@rlzee/ui/components/ui/label";
import { cn } from "cn";

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn("flex min-w-0 gap-3", className)}
      {...props}
    />
  );
}

function FieldRoot({ className, ...props }: FieldPrimitive.Root.Props) {
  return (
    <FieldPrimitive.Root
      data-slot="field"
      className={cn("group/field grid gap-1.5", className)}
      {...props}
    />
  );
}

function FieldLabel(props: FieldPrimitive.Label.Props) {
  return (
    <FieldPrimitive.Label
      data-slot="field-label"
      render={<Label />}
      {...props}
    />
  );
}

function FieldControl(props: FieldPrimitive.Control.Props) {
  return <FieldPrimitive.Control data-slot="field-control" {...props} />;
}

function FieldDescription({
  className,
  ...props
}: FieldPrimitive.Description.Props) {
  return (
    <FieldPrimitive.Description
      data-slot="field-description"
      className={cn(
        "text-muted-foreground text-xs mt-0.5 font-normal",
        className
      )}
      {...props}
    />
  );
}

function FieldItem({ className, ...props }: FieldPrimitive.Item.Props) {
  return (
    <FieldPrimitive.Item
      data-slot="field-item"
      className={cn("flex", className)}
      {...props}
    />
  );
}

function FieldError({ className, ...props }: FieldPrimitive.Error.Props) {
  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      className={cn("text-destructive text-xs mt-0.5 font-normal", className)}
      {...props}
    />
  );
}

const FieldValidity: typeof FieldPrimitive.Validity = FieldPrimitive.Validity;

const FieldExports = Object.assign(FieldRoot, {
  Group: FieldGroup,
  Label: FieldLabel,
  Control: FieldControl,
  Description: FieldDescription,
  Item: FieldItem,
  Error: FieldError,
  Validity: FieldValidity,
});

export {
  FieldExports as Field,
  FieldGroup,
  FieldLabel,
  FieldControl,
  FieldDescription,
  FieldItem,
  FieldError,
  FieldValidity,
};
