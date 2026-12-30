"use client";

import { useRef, useState } from "react";
import { useSetAtom } from "jotai";
import { AlertDialog } from "@rlzee/ui/components/ui/alert-dialog";
import { Button } from "@rlzee/ui/components/ui/button";
import { RotateCcw } from "lucide-react";
import type { SimpleEditorTab } from "@creator/features/tour/lib/creator-tour";
import {
  resetSimpleCategoryAtom,
  SIMPLE_CATEGORIES,
} from "../state/simple-category-reset";

export function CategoryResetButton({
  category,
}: {
  category: SimpleEditorTab;
}) {
  const [target, setTarget] = useState<SimpleEditorTab | null>(null);
  const reset = useSetAtom(resetSimpleCategoryAtom);
  const cancel = useRef<HTMLButtonElement>(null);
  const selected = SIMPLE_CATEGORIES[target ?? category];
  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => setTarget(open ? category : null)}
    >
      <AlertDialog.Trigger
        render={
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 px-2 text-xs"
            aria-label={`Reset ${SIMPLE_CATEGORIES[category].label} category`}
            title={`Reset ${SIMPLE_CATEGORIES[category].label}`}
          />
        }
      >
        <RotateCcw className="size-3.5" /> Reset
      </AlertDialog.Trigger>
      <AlertDialog.Content initialFocus={cancel}>
        <AlertDialog.Title>Reset {selected.label}?</AlertDialog.Title>
        <AlertDialog.Description>
          {selected.description} You can undo this reset in one step.
        </AlertDialog.Description>
        <AlertDialog.Actions>
          <AlertDialog.Close render={<Button ref={cancel} variant="ghost" />}>
            Cancel
          </AlertDialog.Close>
          <Button
            onClick={() => {
              if (target) reset(target);
              setTarget(null);
            }}
          >
            Reset {selected.label}
          </Button>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog>
  );
}
