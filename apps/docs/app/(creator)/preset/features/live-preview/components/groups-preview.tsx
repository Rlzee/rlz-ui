"use client";

import { useState } from "react";
import { Select } from "@rlzee/ui/components/ui/select";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import type { IconConfig } from "@rlzee/registry";
import { WorkspaceScrollArea } from "@creator/workspace/components/workspace-scroll-area";
import { ComponentExamplesPreview } from "./component-examples-preview";
import { EmptyState } from "./preview-shell";

export function GroupsPreview({
  groups,
  selectedId,
  edits,
  icons,
}: Pick<PlaygroundState, "groups" | "edits"> & {
  selectedId: string;
  icons?: IconConfig;
}) {
  const group = groups.find(({ id }) => id === selectedId) ?? groups[0];
  const components = [
    ...new Set(group?.members.map(({ component }) => component)),
  ];
  const [chosen, setChosen] = useState("");
  const component = components.includes(chosen) ? chosen : components[0];
  if (!group || !component)
    return (
      <WorkspaceScrollArea>
        <EmptyState>Add component parts to the group to preview them.</EmptyState>
      </WorkspaceScrollArea>
    );
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background p-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{group.name}</p>
          <p className="text-xs text-muted-foreground">
            Changes apply to every member. Choose a component to inspect.
          </p>
        </div>
        <Select
          value={component}
          onValueChange={(value) => {
            if (typeof value === "string") setChosen(value);
          }}
        >
          <Select.Trigger
            className="max-w-52"
            aria-label="Group preview component"
          >
            <Select.Value>{component}</Select.Value>
            <Select.Icon />
          </Select.Trigger>
          <Select.Content>
            <Select.List>
              {components.map((slug) => (
                <Select.Item key={slug} value={slug}>
                  <Select.ItemIndicator />
                  <Select.ItemText>{slug}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Content>
        </Select>
      </header>
      <WorkspaceScrollArea>
        <ComponentExamplesPreview
          slug={component}
          edits={edits}
          icons={icons}
        />
      </WorkspaceScrollArea>
    </div>
  );
}
