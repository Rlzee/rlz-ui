"use client";

import { useState } from "react";
import { SIMPLE_TARGETS } from "../../lib/simple-creator";
import type { PlaygroundState } from "../../lib/playground-state";
import { ComponentExamplesPreview } from "./component-examples-preview";
import { SimpleSelect } from "../shared/simple-select";

export function SimplePreview({ edits }: Pick<PlaygroundState, "edits">) {
  const [component, setComponent] = useState("overview");
  const components =
    component === "overview"
      ? ["button", "input", "card", "select"]
      : [component];
  return (
    <div className="space-y-6 p-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Your interface, together.</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Real components. One shared design. Changes appear here as you edit.
          </p>
        </div>
        <div className="flex w-44 flex-col gap-2 text-xs">
          <span>Preview</span>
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
        </div>
      </header>
      {components.map((slug) => (
        <section
          key={slug}
          aria-label={`${slug} preview`}
          className="overflow-hidden rounded-lg border"
        >
          <h2 className="border-b px-4 py-3 text-sm font-medium">
            {SIMPLE_TARGETS.find((target) => target.component === slug)?.label}
          </h2>
          <ComponentExamplesPreview slug={slug} edits={edits} />
        </section>
      ))}
    </div>
  );
}
