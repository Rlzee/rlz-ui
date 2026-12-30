"use client";

import { useContext } from "react";
import dynamic from "next/dynamic";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import type { IconConfig } from "@rlzee/registry";
import { playgroundExamples } from "@creator/features/live-preview/lib/playground-examples";
import { isSourcePreviewComponent } from "@creator/features/live-preview/lib/source-preview/catalog";
import { SourcePreviewAppliedContext } from "@creator/features/live-preview/lib/source-preview/applied-context";
import { EmptyState } from "./preview-shell";

const SourceComponentPreview = dynamic(
  () =>
    import("./source-component-preview").then(
      (module) => module.SourceComponentPreview
    ),
  { ssr: false }
);

export function ComponentExamplesPreview({
  slug,
  edits,
  icons,
}: Pick<PlaygroundState, "edits"> & { slug: string; icons?: IconConfig }) {
  const onApplied = useContext(SourcePreviewAppliedContext);
  if (!isSourcePreviewComponent(slug) || !playgroundExamples(slug).length)
    return <EmptyState>No example available for this component.</EmptyState>;
  return (
    <SourceComponentPreview
      key={slug}
      slug={slug}
      edits={edits}
      icons={icons}
      onApplied={onApplied}
    />
  );
}
