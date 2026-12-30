"use client";

import { ExternalLink } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Tooltip } from "@rlzee/ui/components/ui/tooltip";
import { useDetachedPreview } from "@creator/features/live-preview/hooks/use-detached-preview";

export function OpenPreviewButton({ visible }: { visible: boolean }) {
  // Keep publishing when the toolbar switches to History, Diff or an editor.
  const href = useDetachedPreview();
  if (!visible) return null;
  return (
    <Tooltip.Provider delay={0} closeDelay={0}>
      <Tooltip
        triggerRender={
          <Button
            variant="ghost"
            size="sm"
            aria-label="Open preview"
            disabled={!href}
            render={href ? (
              <a href={href} target="_blank" rel="noopener noreferrer" />
            ) : undefined}
          >
            <ExternalLink />
          </Button>
        }
        popupContent="Open preview in a new tab"
        popupProps={{ positionerProps: { side: "bottom" } }}
      />
    </Tooltip.Provider>
  );
}
