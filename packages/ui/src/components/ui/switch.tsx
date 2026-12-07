"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "cn";

function SwitchRoot({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full border border-transparent outline-none ring-0",
        "data-checked:bg-primary data-checked:text-primary-foreground data-checked:shadow-md",
        "data-unchecked:bg-accent",
        "transition-[background-color,box-shadow,filter] duration-200 motion-reduce:transition-none",
        "focus-visible:state-focus-ring aria-invalid:state-invalid",
        "data-disabled:state-disabled",
        className
      )}
      {...props}
    />
  );
}

function SwitchThumb({ className, ...props }: SwitchPrimitive.Thumb.Props) {
  return (
    <SwitchPrimitive.Thumb
      data-slot="switch-thumb"
      className={cn(
        "pointer-events-none block size-4 rounded-full ring-0 select-none",
        "data-unchecked:bg-background dark:data-unchecked:bg-foreground",
        "data-checked:bg-primary-foreground",
        "transition-[translate,background-color] duration-200 motion-reduce:transition-none",
        "data-unchecked:translate-x-0",
        "data-checked:translate-x-[calc(100%-2px)]",
        "rtl:data-checked:-translate-x-[calc(100%-2px)]",
        className
      )}
      {...props}
    />
  );
}

type SwitchProps = SwitchPrimitive.Root.Props & {
  thumbProps?: SwitchPrimitive.Thumb.Props;
};

function Switch({ thumbProps, ...props }: SwitchProps) {
  return (
    <SwitchRoot {...props}>
      <SwitchThumb {...thumbProps} />
    </SwitchRoot>
  );
}

const SwitchExports = Object.assign(Switch, {
  Root: SwitchRoot,
  Thumb: SwitchThumb,
});

export { SwitchExports as Switch, SwitchRoot, SwitchThumb, type SwitchProps };
