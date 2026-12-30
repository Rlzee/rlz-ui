"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

import { demoPaths } from "@rlzee/ui/components/examples";
import { CodeTriggerWrapper } from "./code-trigger-wrapper";
import { CodeBlock } from "./code-block";
import { Pre } from "./Pre";

import { cn } from "@rlzee/ui/lib/cn";

// A loadable component must retain its identity across its parent's renders.
const demos = new Map<string, ComponentType>();
function getDemo(entry: string) {
  let component = demos.get(entry);
  if (!component) {
    component = dynamic(
      () => import(`@rlzee/ui/components/examples/ui/${entry}`),
      {
        ssr: false,
      }
    );
    demos.set(entry, component);
  }
  return component;
}

export function ComponentPreviewClient({
  name,
  highlighted,
  rawCode,
  className,
  demoClassName,
}: {
  name: string;
  highlighted: string;
  rawCode: string;
  className?: string;
  demoClassName?: string;
}) {
  const entry = demoPaths[name];
  const DemoComponent = entry ? getDemo(entry) : null;

  return (
    <div className={cn("flex flex-col", className)}>
      <div
        className={cn(
          "relative h-87.5 bg-card flex items-center justify-center p-6 border border-b-0 rounded-t-md",
          demoClassName
        )}
      >
        {DemoComponent ? (
          <DemoComponent />
        ) : (
          <p className="text-muted-foreground text-sm">Not found: {name}</p>
        )}
      </div>
      <CodeTriggerWrapper>
        <CodeBlock
          rawCode={rawCode}
          className="mt-0 rounded-t-none border-t-0 dark:border-t-0 h-80"
        >
          <Pre dangerouslySetInnerHTML={{ __html: highlighted }} />
        </CodeBlock>
      </CodeTriggerWrapper>
    </div>
  );
}
