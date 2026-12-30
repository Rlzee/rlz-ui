"use client";

import "./border-flash.css";
import type { CSSProperties } from "react";
import { cn } from "@rlzee/ui/lib/cn";

type Orientation = "top" | "right" | "bottom" | "left" | "x" | "y" | "all";
type Animation = "bottom" | "top" | "left" | "right" | "none";

const getBorderAnim = (side: Animation) => {
  if (side === "none") return undefined;
  const vertical = side === "top" || side === "bottom";
  const delays = { bottom: 0, top: 0.1, left: 0.2, right: 0.3 };
  return {
    transformOrigin: side,
    animation: `rlz-border-${vertical ? "y" : "x"} 1s ease-out ${delays[side]}s both, rlz-border-flash 600ms ease-in-out`,
  } satisfies CSSProperties;
};

interface BorderFlashProps {
  border: Orientation;
  animation: Animation;
  dashed?: boolean;
  className?: string;
}

const BorderFlash = ({
  border,
  animation,
  dashed = false,
  className,
}: BorderFlashProps) => {
  const borderClassMap: Record<Orientation, string> = {
    top: "border-t",
    right: "border-r",
    bottom: "border-b",
    left: "border-l",
    x: "border-x",
    y: "border-y",
    all: "border",
  };

  return (
    <div
      data-slot="border-flash"
      aria-hidden="true"
      className={cn(
        "transition-[border-color,opacity]",
        "rlz-border-flash",
        "duration-100 ease-in-out",
        borderClassMap[border],
        "border-border",
        className,
        dashed && "border-dashed"
      )}
      style={getBorderAnim(animation)}
    />
  );
};

interface BorderFlashBoxProps {
  children?: React.ReactNode;
  className?: string;
}

/** Reveal four fixed segments so rounded corners never stretch or slide. */
const FRAME_SEGMENTS = [
  {
    clip: "polygon(0% 0%, 100% 0%, 50% 50%)",
    initial: "inset(0% 100% 0% 0%)",
    delay: 0.2,
  },
  {
    clip: "polygon(100% 0%, 100% 100%, 50% 50%)",
    initial: "inset(100% 0% 0% 0%)",
    delay: 0,
  },
  {
    clip: "polygon(100% 100%, 0% 100%, 50% 50%)",
    initial: "inset(0% 0% 0% 100%)",
    delay: 0.3,
  },
  {
    clip: "polygon(0% 100%, 0% 0%, 50% 50%)",
    initial: "inset(0% 0% 100% 0%)",
    delay: 0.1,
  },
] as const;

const BorderFlashFrame = ({ className }: { className?: string }) => (
  <div
    data-slot="border-flash-frame"
    aria-hidden="true"
    className={cn("pointer-events-none absolute inset-0 rounded-md", className)}
  >
    {FRAME_SEGMENTS.map((segment) => (
      <div
        key={segment.clip}
        className="absolute inset-0 rounded-[inherit]"
        style={{ clipPath: segment.clip }}
      >
        <div
          className="rlz-border-segment absolute inset-0 rounded-[inherit]"
          style={{
            "--rlz-border-from": segment.initial,
            animationDelay: `${segment.delay}s`,
          } as CSSProperties}
        >
          <BorderFlash
            border="all"
            animation="none"
            className="absolute inset-0 rounded-[inherit]"
          />
        </div>
      </div>
    ))}
  </div>
);

const BorderFlashBox: React.FC<BorderFlashBoxProps> = ({
  children,
  className,
}) => {
  return (
    <div
      data-slot="border-flash-box"
      className={cn("relative w-full p-6 rounded-md", className)}
    >
      <BorderFlashFrame className="z-10 rounded-[inherit]" />

      {/* Content */}
      <div className="relative bg-background">{children}</div>
    </div>
  );
};

const BorderFlashExports = Object.assign(BorderFlash, {
  Frame: BorderFlashFrame,
  Box: BorderFlashBox,
});

export { BorderFlashExports as BorderFlash, BorderFlashFrame, BorderFlashBox };
