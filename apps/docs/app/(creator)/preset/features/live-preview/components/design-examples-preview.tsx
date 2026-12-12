"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { HOMEPAGE_EXAMPLES } from "@/lib/homepage-examples";
import { SIMPLE_TARGETS } from "@creator/features/components/lib/simple-properties";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import { ComponentExamplesPreview } from "./component-examples-preview";
import { SimpleSelect } from "@creator/shared/components/simple-select";

const PresetExamples = dynamic(() =>
  import("@/components/home/preset-examples").then(
    (module) => module.PresetExamples
  )
);

export function DesignExamplesPreview({
  preset,
  edits,
  layout = "homepage",
}: Pick<PlaygroundState, "preset" | "edits"> & {
  layout?: "homepage" | "creator";
}) {
  const [mode, setMode] = useState("examples");
  const [example, setExample] = useState("all");
  const [component, setComponent] = useState("overview");
  const livePreset = useMemo(
    () => ({
      ...preset,
      components: { ...preset.components, ...edits },
    }),
    [preset, edits]
  );
  const selectedExample = HOMEPAGE_EXAMPLES.find((item) => item.id === example);
  const components =
    component === "overview"
      ? ["button", "input", "card", "select"]
      : [component];
  return (
    <div className="space-y-6 px-5 pb-5">
      <header className="sticky top-0 z-20 -mx-5 flex flex-wrap items-start justify-between gap-4 border-b bg-background p-5">
        <div>
          <h1 className="text-xl font-semibold">Your interface, together.</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Try your design on real interfaces from the homepage, or inspect
            individual components.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="flex w-44 flex-col gap-2 text-xs">
            <span>Preview</span>
            <SimpleSelect
              label="Preview type"
              value={mode}
              options={[
                ["examples", "Homepage examples"],
                ["components", "Components"],
              ]}
              onChange={setMode}
            />
          </div>
          <div className="flex w-48 flex-col gap-2 text-xs">
            <span>{mode === "examples" ? "Example" : "Component"}</span>
            {mode === "examples" ? (
              <SimpleSelect
                label="Preview example"
                value={example}
                options={[
                  ["all", "All homepage examples"],
                  ...HOMEPAGE_EXAMPLES.map(
                    (item) => [item.id, item.label] as const
                  ),
                ]}
                onChange={setExample}
              />
            ) : (
              <SimpleSelect
                label="Simple preview component"
                value={component}
                options={[
                  ["overview", "Overview"],
                  ...SIMPLE_TARGETS.map(
                    (target) => [target.component, target.label] as const
                  ),
                ]}
                onChange={setComponent}
              />
            )}
          </div>
        </div>
      </header>
      <p className="text-xs text-muted-foreground">
        Preview only · Switching examples never replaces your preset. Demo
        interactions are local.
      </p>
      {mode === "examples" ? (
        <section
          aria-label={
            selectedExample
              ? `${selectedExample.label} example`
              : "Homepage examples"
          }
          className="min-w-0"
        >
          <PresetExamples
            preset={livePreset}
            example={selectedExample?.id}
            layout={layout}
          />
        </section>
      ) : (
        components.map((slug) => (
          <section
            key={slug}
            aria-label={`${slug} preview`}
            className="overflow-hidden rounded-lg border"
          >
            <h2 className="border-b px-4 py-3 text-sm font-medium">
              {
                SIMPLE_TARGETS.find((target) => target.component === slug)
                  ?.label
              }
            </h2>
            <ComponentExamplesPreview slug={slug} edits={edits} />
          </section>
        ))
      )}
    </div>
  );
}
