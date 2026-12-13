"use client";

import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cn } from "cn";

function SliderRoot({ className, ...props }: SliderPrimitive.Root.Props) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        "data-[orientation=horizontal]:w-full",
        "data-[orientation=vertical]:h-full",
        className
      )}
      {...props}
    />
  );
}

function SliderValue(props: SliderPrimitive.Value.Props) {
  return <SliderPrimitive.Value data-slot="slider-value" {...props} />;
}

function SliderControl({ className, ...props }: SliderPrimitive.Control.Props) {
  return (
    <SliderPrimitive.Control
      data-slot="slider-control"
      className={cn(
        "flex touch-none items-center justify-center select-none",
        "data-[orientation=horizontal]:w-full data-[orientation=horizontal]:py-1.5",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:px-1.5",
        "data-disabled:state-disabled",
        className
      )}
      {...props}
    />
  );
}

function SliderTrack({ className, ...props }: SliderPrimitive.Track.Props) {
  return (
    <SliderPrimitive.Track
      data-slot="slider-track"
      className={cn(
        "rounded bg-accent select-none",
        "data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full",
        "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1",
        className
      )}
      {...props}
    />
  );
}

function SliderIndicator({
  className,
  ...props
}: SliderPrimitive.Indicator.Props) {
  return (
    <SliderPrimitive.Indicator
      data-slot="slider-indicator"
      className={cn("rounded bg-primary select-none", className)}
      {...props}
    />
  );
}

function SliderThumb({ className, ...props }: SliderPrimitive.Thumb.Props) {
  return (
    <SliderPrimitive.Thumb
      data-slot="slider-thumb"
      className={cn(
        "size-3.5 shrink-0 rounded-full bg-primary outline-1 outline-ring select-none",
        "focus-visible:state-focus-ring",
        className
      )}
      {...props}
    />
  );
}

type SliderProps = SliderPrimitive.Root.Props & {
  controlProps?: SliderPrimitive.Control.Props;
  trackProps?: SliderPrimitive.Track.Props;
  indicatorProps?: SliderPrimitive.Indicator.Props;
  thumbProps?: Omit<SliderPrimitive.Thumb.Props, "index">;
};

function Slider({
  value,
  defaultValue,
  min = 0,
  max = 100,
  children,
  controlProps,
  trackProps,
  indicatorProps,
  thumbProps,
  ...props
}: SliderProps) {
  const values = value ?? defaultValue ?? min;
  const thumbCount = Array.isArray(values) ? values.length : 1;

  return (
    <SliderRoot
      value={value}
      defaultValue={defaultValue ?? (value === undefined ? min : undefined)}
      min={min}
      max={max}
      {...props}
    >
      {children}

      <SliderControl {...controlProps}>
        <SliderTrack {...trackProps}>
          <SliderIndicator {...indicatorProps} />

          {Array.from({ length: thumbCount }, (_, index) => (
            <SliderThumb key={index} {...thumbProps} index={index} />
          ))}
        </SliderTrack>
      </SliderControl>
    </SliderRoot>
  );
}

const SliderExports = Object.assign(Slider, {
  Root: SliderRoot,
  Value: SliderValue,
  Control: SliderControl,
  Track: SliderTrack,
  Indicator: SliderIndicator,
  Thumb: SliderThumb,
});

export {
  SliderExports as Slider,
  SliderRoot,
  SliderValue,
  SliderControl,
  SliderTrack,
  SliderIndicator,
  SliderThumb,
  type SliderProps,
};
