"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { Button } from "@rlz/ui/components/ui/button";
import { Check, Minus } from "lucide-react";
import { componentEditsAtom } from "@creator/core/state/preset-builder";
import { EditorHelp } from "@creator/shared/components/visual-choices";
import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import {
  COMPONENT_CHOICES,
  selectedComponentMembers,
} from "../lib/component-families";
import {
  applyGradientStyleAtom,
  gradientTargets,
  gradientStyleStatus,
  removeGradientStyleAtom,
  GRADIENT_CLASS,
} from "../state/gradient-style";
import {
  applyBlurStyleAtom,
  blurTargets,
  blurStyleStatus,
  removeBlurStyleAtom,
} from "../state/blur-style";
import type { QuickStyleStatus } from "../state/quick-style-status";

export function ComponentGroupProperties({ selected }: { selected: string[] }) {
  const applyGradient = useSetAtom(applyGradientStyleAtom);
  const applyBlur = useSetAtom(applyBlurStyleAtom);
  const removeGradient = useSetAtom(removeGradientStyleAtom);
  const removeBlur = useSetAtom(removeBlurStyleAtom);
  const edits = useAtomValue(componentEditsAtom);
  const choices = COMPONENT_CHOICES.filter(({ id }) => selected.includes(id));
  const families = [...new Set(choices.map(({ family }) => family))];

  return families.map((family) => {
    const group = choices.filter((choice) => choice.family === family);
    const members = selectedComponentMembers(group.map(({ id }) => id));
    const compatible = gradientTargets(members);
    const popups = blurTargets(members);
    return (
      <section
        key={family}
        aria-label={`${family} properties`}
        className="border-t pt-3"
      >
        <CollapsibleProperties name={family} defaultOpen>
          <div className="space-y-3 py-2">
            <p className="text-[11px] text-muted-foreground">
              {group.map(({ label }) => label).join(", ")}
            </p>
            <section
              aria-label={`${family} quick styles`}
              className="space-y-2"
            >
              <h4 className="text-xs font-medium">Quick styles</h4>
              <div className="grid grid-cols-2 gap-2">
                {!!compatible.length && (
                  <StyleTile
                    label="Gradient"
                    status={gradientStyleStatus(edits, members)}
                    sampleClass={`${GRADIENT_CLASS} text-primary-foreground`}
                    help={`${compatible.join(
                      ", "
                    )} only. Button and Badge: Primary variant only. Switch and Checkbox: checked only. Click to apply; click again to remove. A partial selection is completed on click.`}
                    onClick={() =>
                      gradientStyleStatus(edits, members) === "all"
                        ? removeGradient(members)
                        : applyGradient(members)
                    }
                  />
                )}
                {!!popups.length && (
                  <StyleTile
                    label="Blur"
                    status={blurStyleStatus(edits, members)}
                    sampleClass="border bg-popover/70 text-popover-foreground backdrop-blur-md"
                    help={`Popups only: ${popups
                      .map(({ component }) => component)
                      .join(
                        ", "
                      )}. Translucent background with backdrop blur. Fields and triggers stay unchanged. Click again to remove and restore the native popup background.`}
                    onClick={() =>
                      blurStyleStatus(edits, members) === "all"
                        ? removeBlur(members)
                        : applyBlur(members)
                    }
                  />
                )}
              </div>
              {!compatible.length && !popups.length && (
                <p className="text-[11px] text-muted-foreground">
                  No compatible styles available yet.
                </p>
              )}
            </section>
          </div>
        </CollapsibleProperties>
      </section>
    );
  });
}

function StyleTile({
  label,
  status,
  sampleClass,
  help,
  onClick,
}: {
  label: string;
  status: QuickStyleStatus;
  sampleClass: string;
  help: string;
  onClick: () => void;
}) {
  return (
    <div
      className={`min-w-0 overflow-hidden rounded-md border ${
        status !== "none" ? "border-primary/50 bg-primary/5" : "border-border"
      }`}
    >
      <Button
        variant="ghost"
        aria-label={label}
        aria-pressed={status === "mixed" ? "mixed" : status === "all"}
        onClick={onClick}
        className="h-auto w-full flex-col gap-2 rounded-none px-2 py-3 text-xs"
      >
        <span
          aria-hidden="true"
          className={`flex h-7 w-12 items-center justify-center rounded-md text-[10px] ${sampleClass}`}
        >
          Aa
        </span>
        {label}
      </Button>
      <div className="flex min-h-7 items-center justify-between gap-1 border-t border-border/50 px-2">
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          {status === "all" ? (
            <Check className="size-3 text-primary" aria-hidden="true" />
          ) : status === "mixed" ? (
            <Minus className="size-3" aria-hidden="true" />
          ) : null}
          {status === "all"
            ? "Applied"
            : status === "mixed"
            ? "Partial"
            : "Not applied"}
        </span>
        <EditorHelp text={help} />
      </div>
    </div>
  );
}
