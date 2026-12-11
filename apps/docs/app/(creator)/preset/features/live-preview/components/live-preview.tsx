"use client";

import { slugFromId } from "@creator/shared/lib/slug";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";

import { EmptyState } from "./preview-shell";
import { ComponentExamplesPreview } from "./component-examples-preview";
import { GroupsPreview } from "./groups-preview";
import { DesignExamplesPreview } from "./design-examples-preview";

/**
 * Live preview of the playground: reflects whatever is selected in the
 * explorer. Global settings share the interactive examples available in Simple
 * mode, while components and groups keep their dedicated previews.
 */
export function LivePreview({ state }: { state: PlaygroundState }) {
  const { selected, preset, edits, groups, selectedGroup } = state;
  if (!selected) {
    return (
      <EmptyState>
        Select an item in the explorer to preview it here.
      </EmptyState>
    );
  }

  switch (selected.id) {
    case "simple-overview":
    case "info":
    case "colors":
    case "base":
    case "recommendations":
      return (
        <DesignExamplesPreview
          preset={preset}
          edits={edits}
          layout={selected.id === "simple-overview" ? "homepage" : "creator"}
        />
      );
    case "groups":
      return (
        <GroupsPreview
          groups={groups}
          selectedId={selectedGroup}
          edits={edits}
        />
      );
    default:
      return (
        <ComponentExamplesPreview
          slug={slugFromId(selected.id)}
          edits={edits}
        />
      );
  }
}
