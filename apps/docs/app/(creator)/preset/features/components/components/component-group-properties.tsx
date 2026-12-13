"use client";

import { useSetAtom } from "jotai";
import { VisualChoices } from "@creator/shared/components/visual-choices";
import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import {
  COMPONENT_CHOICES,
  selectedComponentMembers,
} from "../lib/component-families";
import {
  applyGradientStyleAtom,
  gradientTargets,
} from "../tests/state/gradient-style";
import { applyBlurStyleAtom, blurTargets } from "../tests/state/blur-style";

export function ComponentGroupProperties({ selected }: { selected: string[] }) {
  const applyGradient = useSetAtom(applyGradientStyleAtom);
  const applyBlur = useSetAtom(applyBlurStyleAtom);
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
              {compatible.length ? (
                <>
                  <VisualChoices
                    label={`${family} quick styles`}
                    action
                    options={[
                      {
                        value: "gradient",
                        label: "Gradient",
                        preview: (
                          <span className="flex h-6 w-10 items-center justify-center rounded-md bg-[linear-gradient(135deg,var(--primary),color-mix(in_srgb,var(--primary)_70%,var(--primary-foreground)))] text-[10px] text-primary-foreground">
                            Aa
                          </span>
                        ),
                      },
                    ]}
                    onChange={() => applyGradient(members)}
                  />
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {compatible.includes("badge")
                      ? "Badge · Primary only. Other variants stay unchanged."
                      : family === "Controls"
                      ? "Button · Primary only. Selects, Fields and other variants stay unchanged."
                      : `Applies to ${compatible
                          .map((component) =>
                            component === "switch" ? "Switches" : "Checkboxes"
                          )
                          .join(
                            " and "
                          )} · Checked only. Other selection controls stay unchanged.`}
                  </p>
                </>
              ) : null}
              {popups.length ? (
                <>
                  <VisualChoices
                    label={`${family} popup styles`}
                    action
                    options={[
                      {
                        value: "blur",
                        label: "Blur",
                        preview: (
                          <span className="flex h-6 w-10 items-center justify-center rounded-md border bg-popover/70 text-[10px] text-popover-foreground backdrop-blur-md">
                            Aa
                          </span>
                        ),
                      },
                    ]}
                    onChange={() => applyBlur(members)}
                  />
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Selected popups only: {popups.map(({ component }) => component).join(", ")}.
                    Translucent background with backdrop blur. Fields and triggers stay unchanged.
                  </p>
                </>
              ) : !compatible.length ? (
                <p className="text-[11px] text-muted-foreground">
                  No compatible styles available yet.
                </p>
              ) : null}
            </section>
          </div>
        </CollapsibleProperties>
      </section>
    );
  });
}
