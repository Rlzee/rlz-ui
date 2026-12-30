"use client";

import type { RegistryPreset } from "@rlzee/registry";

import { Card } from "@rlzee/ui/components/ui/card";

import { PreviewSection } from "./preview-shell";

/* Base: live visuals that react to radius and letter spacing. */
export function BasePreview({ preset }: { preset: RegistryPreset }) {
  const { radius } = preset.base.layout;
  const { letterSpacing } = preset.base.typography;

  return (
    <div className="flex flex-col gap-8 p-4">
      <PreviewSection title="Radius" value={`${radius}rem`}>
        <Card className="border-sidebar-border">
          <Card.Body className="flex flex-wrap items-end gap-4">
            {[
              { label: "sm", r: radius * 0.5 },
              { label: "base", r: radius },
              { label: "lg", r: radius * 1.5 },
              { label: "full", r: 9999 },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className="bg-primary/90 h-16 w-16"
                  style={{ borderRadius: `${item.r}px` }}
                />
                <span className="text-muted-foreground text-[11px]">
                  {item.label}
                </span>
              </div>
            ))}
          </Card.Body>
        </Card>
      </PreviewSection>

      <PreviewSection title="Letter Spacing" value={`${letterSpacing}em`}>
        <Card className="border-sidebar-border">
          <Card.Body>
            <p
              className="text-foreground text-2xl font-semibold"
              style={{ letterSpacing: `${letterSpacing}em` }}
            >
              The quick brown fox jumps
            </p>
            <p
              className="text-muted-foreground mt-2 text-sm"
              style={{ letterSpacing: `${letterSpacing}em` }}
            >
              Sphinx of black quartz, judge my vow — 0123456789.
            </p>
          </Card.Body>
        </Card>
      </PreviewSection>
    </div>
  );
}
