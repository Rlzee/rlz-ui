"use client";

import { slugFromId } from "@creator/shared/lib/slug";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import { WorkspaceScrollArea } from "@creator/workspace/components/workspace-scroll-area";

import { EmptyState } from "./preview-shell";
import { ComponentExamplesPreview } from "./component-examples-preview";
import { GroupsPreview } from "./groups-preview";
import { DesignExamplesPreview } from "./design-examples-preview";
import { iconConfigFromPreset } from "@creator/core/lib/icon-settings";

/**
 * Live preview of the playground: reflects whatever is selected in the
 * explorer. Global settings share the interactive examples available in Simple
 * mode, while components and groups keep their dedicated previews.
 */
export function LivePreview({ state }: { state: PlaygroundState }) {
  const { selected, preset, edits, groups, selectedGroup } = state;
  const icons = iconConfigFromPreset(preset);
  if (!selected) {
    return (
      <WorkspaceScrollArea>
        <EmptyState>
          Select an item in the explorer to preview it here.
        </EmptyState>
      </WorkspaceScrollArea>
    );
  }

  switch (selected.id) {
    case "simple-overview":
    case "info":
    case "colors":
    case "base":
    case "recommendations":
      return (
        <WorkspaceScrollArea>
          <DesignExamplesPreview
            preset={preset}
            edits={edits}
            layout={selected.id === "simple-overview" ? "homepage" : "creator"}
          />
        </WorkspaceScrollArea>
      );
    case "groups":
      return (
        <GroupsPreview
          groups={groups}
          selectedId={selectedGroup}
          edits={edits}
          icons={icons}
        />
      );
    default:
      return (
        <WorkspaceScrollArea>
          <ComponentExamplesPreview
            slug={slugFromId(selected.id)}
            edits={edits}
            icons={icons}
          />
        </WorkspaceScrollArea>
      );
  }
}
