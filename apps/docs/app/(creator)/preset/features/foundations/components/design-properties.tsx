"use client";

import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Slider } from "@rlz/ui/components/ui/slider";
import { defaultPreset } from "@rlz/ui/styles/presets";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import {
  componentEditsAtom,
  presetBuilderAtom,
} from "@creator/core/state/preset-builder";
import {
  applyVisualStyleAtom,
  applyTypographyScaleAtom,
  resetTypographyScaleAtom,
  resetGeometryAtom,
  resetSurfaceBordersAtom,
} from "@creator/features/foundations/state/design-actions";
import {
  applySimplePropertyAtom,
  resetSimplePropertyAtom,
} from "@creator/features/components/state/simple-component-actions";
import {
  BORDER_STYLES,
  borderStyleMembers,
  surfaceBordersAreOriginal,
  typographyMembers,
} from "@creator/features/foundations/lib/style-recipes";
import {
  simplePropertyValue,
  simplePropertyIsOriginal,
} from "@creator/features/components/lib/simple-properties";
import { splitClasses } from "@creator/core/lib/appearance";
import {
  VisualChoices,
  EditorHelp,
  EditorReset,
} from "@creator/shared/components/visual-choices";
import { ExactNumber } from "@creator/shared/components/exact-number";
import { TypographyFontFields } from "./typography-font-fields";
import { typographyPropertyValue } from "../lib/typography-values";

export function DesignProperties() {
  const [preset, setPreset] = useAtom(presetBuilderAtom);
  const edits = useAtomValue(componentEditsAtom);
  const applyStyle = useSetAtom(applyVisualStyleAtom);
  const apply = useSetAtom(applySimplePropertyAtom);
  const scale = useSetAtom(applyTypographyScaleAtom);
  const resetScale = useSetAtom(resetTypographyScaleAtom);
  const resetGeometry = useSetAtom(resetGeometryAtom);
  const resetBorders = useSetAtom(resetSurfaceBordersAtom);
  const bordersOriginal = surfaceBordersAreOriginal(edits);
  const reset = useSetAtom(resetSimplePropertyAtom);
  const headings = typographyMembers("heading");
  const bodies = typographyMembers("body");
  const borderMembers = borderStyleMembers();
  const borderClasses = borderMembers.map(
    ({ component, part }) =>
      new Set(
        splitClasses(
          edits[component]?.partClasses?.[part] ??
            edits[component]?.baseClasses?.[part] ??
            partsOf(component).find(({ name }) => name === part)!.classes
        )
      )
  );
  const updateLayout = (key: "radius" | "spacing", value: number) =>
    setPreset((current) => ({
      ...current,
      base: {
        ...current.base,
        layout: { ...current.base.layout, [key]: value / 16 },
      },
    }));
  const geometry = [
    { value: "0", label: "Sharp" },
    { value: "6", label: "Soft" },
    { value: "16", label: "Rounded" },
    { value: "32", label: "Pill" },
  ];
  const headingWeight = typographyPropertyValue(
    edits,
    headings,
    "font",
    preset.base.utilities
  );
  const bodyWeight = typographyPropertyValue(
    edits,
    bodies,
    "font",
    preset.base.utilities
  );
  const headingSize = simplePropertyValue(edits, headings, "text");
  const bodySize = simplePropertyValue(edits, bodies, "text");
  const fontScale = [
    ["small", "xs", "base"],
    ["regular", "sm", "lg"],
    ["large", "base", "xl"],
  ].find(
    ([, body, heading]) => bodySize === body && headingSize === heading
  )?.[0];
  const capitalization = typographyPropertyValue(
    edits,
    headings,
    "case",
    preset.base.utilities
  );
  const nativeHeadingWeight = typographyPropertyValue(
    {},
    headings,
    "font",
    preset.base.utilities
  );
  const nativeBodyWeight = typographyPropertyValue(
    {},
    bodies,
    "font",
    preset.base.utilities
  );
  const nativeLineHeight = typographyPropertyValue(
    {},
    bodies,
    "leading",
    preset.base.utilities
  );
  const nativeCapitalization = typographyPropertyValue(
    {},
    headings,
    "case",
    preset.base.utilities
  );
  return (
    <div className="space-y-5 px-4 pb-5">
      <section className="space-y-3">
        <SectionTitle
          label="Overall feel"
          help="Spacing and geometry tune shared design values. Individual component overrides remain in place."
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs">Spacing</span>
          <ExactNumber
            label="Global spacing in pixels"
            value={Number((preset.base.layout.spacing * 16).toFixed(2))}
            min={0}
            max={Math.max(12, preset.base.layout.spacing * 16)}
            step={0.1}
            unit="px"
            onChange={(value) => updateLayout("spacing", value)}
          />
        </div>
        <Slider
          aria-label="Global spacing"
          value={preset.base.layout.spacing * 16}
          min={0}
          max={Math.max(12, preset.base.layout.spacing * 16)}
          step={0.1}
          onValueChange={(value) =>
            updateLayout("spacing", Array.isArray(value) ? value[0] : value)
          }
        />
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>Compact</span>
          <span>Airy</span>
        </div>
      </section>
      <section className="space-y-3 border-t pt-4">
        <SectionTitle
          label="Geometry"
          help="The pill direction uses a generous shared radius. Components with their own exact radius remain independent."
          reset={{
            onClick: resetGeometry,
            disabled:
              preset.base.layout.radius === defaultPreset.base.layout.radius,
            title: `Restore original corner radius (${
              defaultPreset.base.layout.radius * 16
            } px)`,
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs">Corner radius</span>
          <ExactNumber
            label="Global corner radius in pixels"
            value={Number((preset.base.layout.radius * 16).toFixed(2))}
            min={0}
            max={Math.max(128, preset.base.layout.radius * 16)}
            step={0.1}
            unit="px"
            onChange={(value) => updateLayout("radius", value)}
          />
        </div>
        <VisualChoices
          label="Geometry"
          columns={4}
          value={String(preset.base.layout.radius * 16)}
          options={geometry.map((item) => ({
            ...item,
            preview: (
              <span
                className="h-6 w-10 border-2 border-current"
                style={{ borderRadius: Number(item.value) }}
              />
            ),
          }))}
          onChange={(value) => updateLayout("radius", Number(value))}
        />
        <Slider
          aria-label="Global roundness"
          value={preset.base.layout.radius * 16}
          min={0}
          max={Math.max(32, preset.base.layout.radius * 16)}
          step={0.5}
          onValueChange={(value) =>
            updateLayout("radius", Array.isArray(value) ? value[0] : value)
          }
        />
      </section>
      <section className="space-y-3 border-t pt-4">
        <SectionTitle
          label="Borders"
          help="Styles decorative borders on cards and popup panels. Inputs, outline buttons and other controls keep their own borders and focus states."
          reset={{
            onClick: resetBorders,
            disabled: bordersOriginal,
            title: "Restore original surface borders and dark rings",
          }}
        />
        <VisualChoices
          label="Global borders"
          columns={4}
          value={
            bordersOriginal
              ? "original"
              : BORDER_STYLES.find(
                  (style) =>
                    borderClasses.length > 0 &&
                    borderClasses.every((tokens) =>
                      splitClasses(style.classes).every((token) =>
                        tokens.has(token)
                      )
                    )
                )?.id
          }
          options={[
            {
              value: "original",
              label: "Original",
              preview: (
                <span className="h-6 w-10 rounded-sm border border-border bg-muted dark:border-0 dark:ring-1 dark:ring-ring/17" />
              ),
            },
            ...BORDER_STYLES.map((style, index) => ({
              value: style.id,
              label: style.label,
              preview: (
                <span
                  className="h-6 w-10 rounded-sm"
                  style={{
                    borderStyle: "solid",
                    borderWidth: index === 0 ? 0 : index === 1 ? 1 : 2,
                    borderColor:
                      index === 3 ? "var(--foreground)" : "var(--border)",
                    background: "var(--muted)",
                  }}
                />
              ),
            })),
          ]}
          onChange={(id) =>
            id === "original"
              ? resetBorders()
              : applyStyle(borderMembers, { kind: "border", id })
          }
        />
      </section>
      <section className="space-y-4 border-t pt-4">
        <SectionTitle
          label="Typography"
          help="Native values are selected directly when they match a choice. Original is shown only for mixed native values or values outside the choices. Each reset restores that setting without touching other styles."
        />
        <TypographyFontFields compact />
        <TypographyChoice
          label="Font scale"
          value={fontScale}
          original={simplePropertyIsOriginal(
            edits,
            [...bodies, ...headings],
            "text"
          )}
          onReset={resetScale}
          options={[
            ["small", "Small"],
            ["regular", "Regular"],
            ["large", "Large"],
          ]}
          onChange={scale}
        />
        <TypographyChoice
          label="Heading weight"
          value={headingWeight}
          defaultValue={nativeHeadingWeight}
          original={simplePropertyIsOriginal(edits, headings, "font")}
          onReset={() => reset(headings, "font")}
          options={[
            ["normal", "Regular"],
            ["medium", "Medium"],
            ["semibold", "Semibold"],
            ["bold", "Bold"],
          ]}
          onChange={(value) => apply(headings, "font", value)}
        />
        <TypographyChoice
          label="Body weight"
          value={bodyWeight}
          defaultValue={nativeBodyWeight}
          original={simplePropertyIsOriginal(edits, bodies, "font")}
          onReset={() => reset(bodies, "font")}
          options={[
            ["normal", "Regular"],
            ["medium", "Medium"],
            ["semibold", "Semibold"],
          ]}
          onChange={(value) => apply(bodies, "font", value)}
        />
        <TypographyChoice
          label="Line height"
          value={typographyPropertyValue(
            edits,
            bodies,
            "leading",
            preset.base.utilities
          )}
          defaultValue={nativeLineHeight}
          original={simplePropertyIsOriginal(edits, bodies, "leading")}
          onReset={() => reset(bodies, "leading")}
          help="Line height is the vertical space between lines of text, not the font size. Tight brings lines closer together; Relaxed spreads them out. Original restores each component's native line height."
          options={[
            ["tight", "Tight"],
            ["normal", "Regular"],
            ["relaxed", "Relaxed"],
          ]}
          onChange={(value) => apply(bodies, "leading", value)}
        />
        <TypographyChoice
          label="Heading capitalization"
          value={capitalization}
          defaultValue={nativeCapitalization}
          original={simplePropertyIsOriginal(edits, headings, "case")}
          onReset={() => reset(headings, "case")}
          options={[
            ["normal-case", "As written"],
            ["uppercase", "UPPERCASE"],
            ["capitalize", "Title Case"],
          ]}
          onChange={(value) => apply(headings, "case", value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs">Letter spacing</span>
          <div className="ml-auto flex items-center gap-2">
            <EditorReset
              label="Restore original letter spacing"
              title={`Restore original letter spacing (${defaultPreset.base.typography.letterSpacing} em)`}
              disabled={
                preset.base.typography.letterSpacing ===
                defaultPreset.base.typography.letterSpacing
              }
              onClick={() =>
                setPreset((current) => ({
                  ...current,
                  base: {
                    ...current.base,
                    typography: {
                      ...current.base.typography,
                      letterSpacing:
                        defaultPreset.base.typography.letterSpacing,
                    },
                  },
                }))
              }
            />
            <ExactNumber
              label="Global letter spacing"
              value={preset.base.typography.letterSpacing}
              min={-0.1}
              max={0.5}
              step={0.005}
              unit="em"
              onChange={(value) =>
                setPreset((current) => ({
                  ...current,
                  base: {
                    ...current.base,
                    typography: {
                      ...current.base.typography,
                      letterSpacing: value,
                    },
                  },
                }))
              }
            />
          </div>
        </div>
      </section>
    </div>
  );
}

function SectionTitle({
  label,
  help,
  reset,
}: {
  label: string;
  help: string;
  reset?: { onClick: () => void; disabled: boolean; title: string };
}) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-xs font-medium">{label}</h3>
      <div className="flex items-center gap-1">
        <EditorHelp text={help} />
        {reset && (
          <EditorReset
            label={`Restore original ${label.toLowerCase()}`}
            title={reset.title}
            disabled={reset.disabled}
            onClick={reset.onClick}
          />
        )}
      </div>
    </div>
  );
}

function TypographyChoice({
  label,
  value,
  options,
  onChange,
  original,
  onReset,
  help,
  defaultValue,
}: {
  label: string;
  value?: string;
  options: [string, string][];
  onChange: (value: string) => void;
  original: boolean;
  onReset: () => void;
  help?: string;
  defaultValue?: string;
}) {
  const defaultOption = options.find(([value]) => value === defaultValue);
  const showOriginal = !defaultOption;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs">{label}</span>
        <div className="flex items-center gap-1">
          {help && <EditorHelp text={help} />}
          <EditorReset
            label={`Restore original ${label.toLowerCase()}`}
            title={
              defaultOption
                ? `Restore default: ${defaultOption[1]}`
                : "Restore each component's original values"
            }
            disabled={original}
            onClick={onReset}
          />
        </div>
      </div>
      <VisualChoices
        label={label}
        value={original ? defaultOption?.[0] ?? "__original" : value}
        options={[
          ...(showOriginal ? [{ value: "__original", label: "Original" }] : []),
          ...options.map(([value, label]) => ({ value, label })),
        ]}
        onChange={(value) =>
          value === "__original" ? onReset() : onChange(value)
        }
      />
    </div>
  );
}
