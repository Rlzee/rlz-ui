"use client";

import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { Separator } from "./separator";

function ToolbarRoot({ className, ...props }: ToolbarPrimitive.Root.Props) {
  return (
    <ToolbarPrimitive.Root
      data-slot="toolbar"
      className={cn(
        "relative flex gap-2 rounded-lg border bg-popover not-dark:bg-clip-padding p-1 text-foreground",
        "data-[orientation=vertical]:flex-col",
        "transition-colors motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  );
}

function ToolbarGroup({ className, ...props }: ToolbarPrimitive.Group.Props) {
  return (
    <ToolbarPrimitive.Group
      data-slot="toolbar-group"
      className={cn(
        "flex items-center gap-1",
        "data-[orientation=vertical]:flex-col",
        className
      )}
      {...props}
    />
  );
}

function ToolbarButton(props: ToolbarPrimitive.Button.Props) {
  return <ToolbarPrimitive.Button data-slot="toolbar-button" {...props} />;
}

function ToolbarSeparator({
  className,
  ...props
}: ToolbarPrimitive.Separator.Props) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="toolbar-separator"
      render={<Separator />}
      className={cn(
        "data-[orientation=horizontal]:my-0.5",
        "data-[orientation=vertical]:my-1.5",
        className
      )}
      {...props}
    />
  );
}

function ToolbarLink(props: ToolbarPrimitive.Link.Props) {
  return <ToolbarPrimitive.Link data-slot="toolbar-link" {...props} />;
}

function ToolbarInput(props: ToolbarPrimitive.Input.Props) {
  return <ToolbarPrimitive.Input data-slot="toolbar-input" {...props} />;
}

type ToolbarTextProps = useRender.ComponentProps<"div">;

function ToolbarText({ className, render, ...props }: ToolbarTextProps) {
  const defaultProps = {
    "data-slot": "toolbar-text",
    className: cn(
      "relative inline-flex self-stretch items-center gap-2 whitespace-nowrap text-sm text-muted-foreground pe-1",
      className
    ),
  };

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    render,
  });
}

const ToolbarExports = Object.assign(ToolbarRoot, {
  Group: ToolbarGroup,
  Button: ToolbarButton,
  Separator: ToolbarSeparator,
  Link: ToolbarLink,
  Input: ToolbarInput,
  Text: ToolbarText,
});

export {
  ToolbarExports as Toolbar,
  ToolbarRoot,
  ToolbarGroup,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarLink,
  ToolbarInput,
  ToolbarText,
  type ToolbarTextProps,
};
