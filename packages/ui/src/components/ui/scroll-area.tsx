"use client";

import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area";
import { cn } from "cn";

function ScrollAreaRoot({
  className,
  ...props
}: ScrollAreaPrimitive.Root.Props) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area-root"
      className={cn("size-full min-h-0", className)}
      {...props}
    />
  );
}

type ScrollAreaViewportProps = ScrollAreaPrimitive.Viewport.Props & {
  scrollFade?: boolean;
  scrollbarGutter?: boolean;
};

function ScrollAreaViewport({
  scrollFade = true,
  scrollbarGutter = true,
  className,
  style,
  ...props
}: ScrollAreaViewportProps) {
  return (
    <ScrollAreaPrimitive.Viewport
      data-slot="scroll-area-viewport"
      className={cn(
        "h-full rounded-[inherit] transition-shadow outline-none data-has-overflow-y:overscroll-y-contain data-has-overflow-x:overscroll-x-contain",
        "focus-visible:state-focus-ring",
        scrollFade &&
          "mask-t-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-start)))] mask-b-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-end)))] mask-l-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-start)))] mask-r-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-end)))] [--fade-size:1.5rem]",
        scrollbarGutter &&
          "data-has-overflow-y:pe-2.5 data-has-overflow-x:pb-2.5",
        className
      )}
      style={(state) => ({
        // Clear Base UI's shorthand before composing with axis-specific styles
        // (for example, Select.List's conditional alignment styles).
        overflow: undefined,
        overflowX: "scroll",
        overflowY: "scroll",
        ...(typeof style === "function" ? style(state) : style),
      })}
      {...props}
    />
  );
}

function ScrollAreaScrollbar({
  className,
  orientation = "vertical",
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props) {
  return (
    <ScrollAreaPrimitive.Scrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "m-1 flex opacity-0 transition-opacity delay-0",
        "data-hovering:opacity-100 data-scrolling:opacity-100 data-hovering:delay-0 data-scrolling:delay-0 data-hovering:duration-100 data-scrolling:duration-0",
        "data-[orientation=vertical]:w-1.5 data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:flex-col",
        "motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  );
}

function ScrollAreaThumb({
  className,
  ...props
}: ScrollAreaPrimitive.Thumb.Props) {
  return (
    <ScrollAreaPrimitive.Thumb
      data-slot="scroll-area-thumb"
      className={cn("relative flex-1 rounded-full bg-border", className)}
      {...props}
    />
  );
}

function ScrollAreaCorner(props: ScrollAreaPrimitive.Corner.Props) {
  return (
    <ScrollAreaPrimitive.Corner data-slot="scroll-area-corner" {...props} />
  );
}

type ScrollAreaProps = ScrollAreaPrimitive.Root.Props & {
  scrollFade?: boolean;
  scrollbarGutter?: boolean;
  orientation?: "vertical" | "horizontal" | "both";
  viewportProps?: ScrollAreaViewportProps;
  scrollbarProps?: Omit<ScrollAreaPrimitive.Scrollbar.Props, "orientation">;
  thumbProps?: ScrollAreaPrimitive.Thumb.Props;
  cornerProps?: ScrollAreaPrimitive.Corner.Props;
};

function ScrollArea({
  children,
  scrollFade = false,
  scrollbarGutter = false,
  orientation = "both",
  viewportProps,
  scrollbarProps,
  thumbProps,
  cornerProps,
  ...props
}: ScrollAreaProps) {
  return (
    <ScrollAreaRoot {...props}>
      <ScrollAreaViewport
        scrollFade={scrollFade}
        scrollbarGutter={scrollbarGutter}
        {...viewportProps}
      >
        {children}
      </ScrollAreaViewport>

      {(orientation === "both" || orientation === "vertical") && (
        <ScrollAreaScrollbar {...scrollbarProps} orientation="vertical">
          <ScrollAreaThumb {...thumbProps} />
        </ScrollAreaScrollbar>
      )}

      {(orientation === "both" || orientation === "horizontal") && (
        <ScrollAreaScrollbar {...scrollbarProps} orientation="horizontal">
          <ScrollAreaThumb {...thumbProps} />
        </ScrollAreaScrollbar>
      )}

      {orientation === "both" && <ScrollAreaCorner {...cornerProps} />}
    </ScrollAreaRoot>
  );
}

const ScrollAreaExports = Object.assign(ScrollArea, {
  Root: ScrollAreaRoot,
  Viewport: ScrollAreaViewport,
  Scrollbar: ScrollAreaScrollbar,
  Thumb: ScrollAreaThumb,
  Corner: ScrollAreaCorner,
});

export {
  ScrollAreaExports as ScrollArea,
  ScrollAreaRoot,
  ScrollAreaViewport,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaCorner,
  type ScrollAreaProps,
  type ScrollAreaViewportProps,
};
