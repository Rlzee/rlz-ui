"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Palette } from "lucide-react";
import { Button } from "@rlz/ui/components/ui/button";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import {
  BorderFlash,
  BorderFlashBox,
} from "@/components/border-flash";
import { presetVariables } from "@/lib/preset-variables";
import { SHOWCASE_PRESETS, showcaseCreatorHref } from "@/lib/showcase-presets";
import { PresetExamples } from "./preset-examples";
import styles from "./preset-showcase.module.css";
import entrance from "./home-entrance.module.css";

function GridIntersection({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      data-showcase-intersection=""
      className={`pointer-events-none absolute z-50 size-2 -translate-x-1/2 -translate-y-1/2 ${className}`}
    >
      <BorderFlashBox className="size-2 rounded-none bg-background p-0" />
    </span>
  );
}

export function PresetShowcase() {
  const [selectedId, setSelectedId] = useState<string>("default");
  const selected = SHOWCASE_PRESETS.find((item) => item.id === selectedId)!;
  const themeCss = useMemo(() => {
    if (selected.id === "default") return "";
    const declarations = (dark: boolean) =>
      Object.entries(presetVariables(selected.preset, dark))
        .map(([name, value]) => `--${name}:${value}`).join(";");
    const selector = `[data-showcase-theme="${selected.id}"]`;
    return `${selector}{${declarations(false)}}.dark ${selector}{${declarations(true)}}`;
  }, [selected]);

  return (
    <section
      id="live-configurator"
      aria-labelledby="preset-showcase-heading"
      className="relative"
    >
      <style>{themeCss}</style>
      <Tabs
        value={selectedId}
        onValueChange={(value) => {
          if (
            typeof value === "string" &&
            SHOWCASE_PRESETS.some((item) => item.id === value)
          )
            setSelectedId(value);
        }}
        className="gap-0"
      >
        <div className="relative">
          <BorderFlash
            border="bottom"
            animation="left"
            dashed
            className="pointer-events-none absolute inset-0"
          />
          <div className={`${entrance.reveal} container flex flex-wrap items-center justify-between gap-x-6`}>
            <span className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
              <Palette className="size-3.5" aria-hidden="true" /> Real
              interfaces. Different design systems.
            </span>
            <Tabs.List
              aria-label="Demo preset"
              activateOnFocus
              className="min-w-0 max-w-full gap-0 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SHOWCASE_PRESETS.map((item) => (
                <Tabs.Tab key={item.id} value={item.id} className="gap-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: item.swatch }}
                    aria-hidden="true"
                  />
                  {item.label}
                </Tabs.Tab>
              ))}
              <Tabs.Indicator
                variant="underline"
                className="motion-reduce:transition-none"
              />
            </Tabs.List>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1440px]">
          <Tabs.Panel
            value={selectedId}
            keepMounted
            className="relative min-w-0"
          >
            <GridIntersection className="left-0 top-0" />
            <GridIntersection className="left-full top-0" />
            <GridIntersection className="left-0 top-full" />
            <GridIntersection className="left-full top-full" />
            <div className={`${entrance.reveal} ${entrance.intro} flex flex-wrap items-end justify-between gap-6 p-6 md:p-8`}>
              <div className="max-w-xl">
                <p className="mb-3 text-xs text-muted-foreground">
                  MADE WITH THE CREATOR
                </p>
                <h2
                  id="preset-showcase-heading"
                  className="text-2xl font-medium tracking-tight md:text-3xl"
                >
                  Same components. Entirely yours.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Real pieces of real apps. Explore the forms, conversations and
                  everyday workflows — then make them yours.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <p className="text-sm font-medium">{selected.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {selected.caption}
                  </p>
                  {"reference" in selected && (
                    <a
                      href={selected.reference.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4"
                    >
                      Inspired by {selected.reference.label}{" "}
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <Button
                  size="sm"
                  render={<Link href={showcaseCreatorHref(selected.id)} prefetch={false} />}
                >
                  {selected.id === "default"
                    ? "Open Creator"
                    : "Customize this preset"}{" "}
                  <ArrowUpRight aria-hidden="true" />
                </Button>
              </div>
            </div>
            <div className="relative">
              <BorderFlash
                border="top"
                animation="right"
                dashed
                className="pointer-events-none absolute inset-x-0 top-0 z-10"
              />
              <GridIntersection className="left-0 top-0" />
              <GridIntersection className="left-full top-0" />
              <div
                data-preset-demo={selected.id}
                data-showcase-theme={selected.id}
                style={{
                  fontFamily: "var(--font-sans)",
                  letterSpacing: "var(--tracking-normal)",
                }}
                className={`${styles.canvas} min-w-0 bg-background p-6 text-foreground md:p-8 xl:p-10`}
              >
                <PresetExamples preset={selected.preset} />
              </div>
            </div>
          </Tabs.Panel>
        </div>
        <div className="relative">
          <BorderFlash
            border="top"
            animation="left"
            dashed
            className="pointer-events-none absolute inset-0"
          />
          <p className={`${entrance.reveal} container py-4 text-xs text-muted-foreground`}>
            Built with rlz-ui. Styled by one preset. All interactions are local
            demos — nothing is saved or sent.
          </p>
        </div>
      </Tabs>
    </section>
  );
}
