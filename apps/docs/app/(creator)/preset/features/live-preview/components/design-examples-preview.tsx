"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { HOMEPAGE_EXAMPLES } from "@/lib/homepage-examples";
import { SIMPLE_TARGETS } from "@creator/features/components/lib/simple-properties";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import { ComponentExamplesPreview } from "./component-examples-preview";
import { SimpleSelect } from "@creator/shared/components/simple-select";
import { iconConfigFromPreset } from "@creator/core/lib/icon-settings";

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
  const iconConfig = useMemo(() => iconConfigFromPreset(preset), [preset]);
  const selectedExample = HOMEPAGE_EXAMPLES.find((item) => item.id === example);
  const components =
    component === "overview"
      ? ["button", "input", "card", "select"]
      : [component];
  return (
    <div className="space-y-4 px-5 pb-5">
      <header className="sticky top-0 z-20 -mx-5 flex py-4 items-center gap-3 bg-background px-5">
        <h1 className="min-w-0 flex-1 truncate text-sm font-medium">
          Your interface, together.
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <div className="w-44">
            <SimpleSelect
              size="sm"
              label="Preview type"
              value={mode}
              options={[
                ["examples", "Examples"],
                ["components", "Components"],
              ]}
              onChange={setMode}
            />
          </div>
          <div className="w-56">
            {mode === "examples" ? (
              <SimpleSelect
                size="sm"
                label="Preview example"
                value={example}
                options={[
                  ["all", "All examples"],
                  ...HOMEPAGE_EXAMPLES.map(
                    (item) => [item.id, item.label] as const
                  ),
                ]}
                onChange={setExample}
              />
            ) : (
              <SimpleSelect
                size="sm"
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
            <ComponentExamplesPreview
              slug={slug}
              edits={edits}
              icons={iconConfig}
            />
          </section>
        ))
      )}
    </div>
  );
}
