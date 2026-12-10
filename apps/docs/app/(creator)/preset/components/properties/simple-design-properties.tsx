"use client";

import { useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { Slider } from "@rlz/ui/components/ui/slider";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import {
  componentEditsAtom,
  presetBuilderAtom,
} from "../../state/preset-builder";
import {
  applyVisualStyleAtom,
  applySimplePropertyAtom,
  applyTypographyScaleAtom,
} from "../../state/simple-creator";
import {
  BORDER_STYLES,
  ELEVATION_STYLES,
  MOTION_STYLES,
  globalStyleMembers,
  elevationClasses,
  typographyMembers,
} from "../../lib/style-recipes";
import { simplePropertyValue } from "../../lib/simple-creator";
import { splitClasses } from "../../lib/appearance";
import { VisualChoices, EditorHelp } from "../shared/visual-choices";
import { ExactNumber } from "../shared/exact-number";
import { TypographyFontFields } from "./typography-font-fields";

export function SimpleDesignProperties() {
  const [preset, setPreset] = useAtom(presetBuilderAtom);
  const edits = useAtomValue(componentEditsAtom);
  const applyStyle = useSetAtom(applyVisualStyleAtom);
  const apply = useSetAtom(applySimplePropertyAtom);
  const scale = useSetAtom(applyTypographyScaleAtom);
  const [intensity, setIntensity] = useState(1);
  const members = globalStyleMembers();
  const headings = typographyMembers("heading");
  const bodies = typographyMembers("body");
  const classes = members.map(
    ({ component, part }) =>
      new Set(
        splitClasses(
          edits[component]?.partClasses?.[part] ??
            edits[component]?.baseClasses?.[part] ??
            partsOf(component).find(({ name }) => name === part)!.classes
        )
      )
  );
  const matches = (value: string) =>
    classes.length > 0 &&
    classes.every((tokens) =>
      splitClasses(value).every((token) => tokens.has(token))
    );
  const elevation = ELEVATION_STYLES.flatMap(({ id }) =>
    [0, 1, 2].map((level) => ({
      id,
      intensity: level,
      classes: elevationClasses(id, level)!,
    }))
  ).find((entry) => matches(entry.classes));
  const activeIntensity =
    elevation && elevation.id !== "flat" ? elevation.intensity : intensity;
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
  const headingWeight = simplePropertyValue(edits, headings, "font");
  const bodyWeight = simplePropertyValue(edits, bodies, "font");
  const headingSize = simplePropertyValue(edits, headings, "text");
  const bodySize = simplePropertyValue(edits, bodies, "text");
  const fontScale = [
    ["small", "xs", "base"],
    ["regular", "sm", "lg"],
    ["large", "base", "xl"],
  ].find(
    ([, body, heading]) => bodySize === body && headingSize === heading
  )?.[0];
  const capitalization = simplePropertyValue(edits, headings, "case");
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
        />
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
          help="Applies a border recipe to all compatible main controls and surfaces. Focus states and unselected parts are preserved."
        />
        <VisualChoices
          label="Global borders"
          columns={4}
          value={BORDER_STYLES.find((style) => matches(style.classes))?.id}
          options={BORDER_STYLES.map((style, index) => ({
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
          }))}
          onChange={(id) => applyStyle(members, { kind: "border", id })}
        />
      </section>
      <section className="space-y-3 border-t pt-4">
        <SectionTitle
          label="Elevation"
          help="These recipes replace base shadows on compatible controls and surfaces. Hover and focus behavior remain independent."
        />
        <VisualChoices
          label="Global elevation"
          value={elevation?.id}
          options={ELEVATION_STYLES.map(({ id, label }) => ({
            value: id,
            label,
            preview: <ElevationSample id={id} />,
          }))}
          onChange={(id) =>
            applyStyle(members, {
              kind: "elevation",
              id,
              intensity: activeIntensity,
            })
          }
        />
        <VisualChoices
          label="Elevation intensity"
          value={String(activeIntensity)}
          options={[
            { value: "0", label: "Low" },
            { value: "1", label: "Medium" },
            { value: "2", label: "High" },
          ]}
          onChange={(value) => {
            setIntensity(Number(value));
            if (elevation && elevation.id !== "flat")
              applyStyle(members, {
                kind: "elevation",
                id: elevation.id,
                intensity: Number(value),
              });
          }}
        />
      </section>
      <section className="space-y-4 border-t pt-4">
        <SectionTitle
          label="Typography"
          help="Font scale, weights and line height write ordinary overrides on main controls and heading parts. Explicit size variants keep their own rules."
        />
        <TypographyFontFields compact />
        <TypographyChoice
          label="Font scale"
          value={fontScale}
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
          options={[
            ["normal", "Regular"],
            ["medium", "Medium"],
            ["semibold", "Semibold"],
          ]}
          onChange={(value) => apply(bodies, "font", value)}
        />
        <TypographyChoice
          label="Line height"
          value={simplePropertyValue(edits, bodies, "leading")}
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
          options={[
            ["normal-case", "Original"],
            ["uppercase", "UPPERCASE"],
            ["capitalize", "Title Case"],
          ]}
          onChange={(value) => apply(headings, "case", value)}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs">Letter spacing</span>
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
      </section>
      <section className="space-y-3 border-t pt-4">
        <SectionTitle
          label="Motion"
          help="Base interaction transitions only. Enter and exit animations remain available in Advanced. Motion recipes respect reduced-motion preferences."
        />
        <VisualChoices
          label="Global motion"
          value={MOTION_STYLES.find((style) => matches(style.classes))?.id}
          options={MOTION_STYLES.map(({ id, label }) => ({ value: id, label }))}
          onChange={(id) => applyStyle(members, { kind: "motion", id })}
        />
      </section>
    </div>
  );
}

function SectionTitle({ label, help }: { label: string; help: string }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-xs font-medium">{label}</h3>
      <EditorHelp text={help} />
    </div>
  );
}

function TypographyChoice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value?: string;
  options: [string, string][];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <span className="text-xs">{label}</span>
      <VisualChoices
        label={label}
        value={value}
        options={options.map(([value, label]) => ({ value, label }))}
        onChange={onChange}
      />
    </div>
  );
}

export function ElevationSample({ id }: { id: string }) {
  const shadows: Record<string, string> = {
    flat: "none",
    soft: "0 3px 8px #0003",
    hard: "3px 3px 0 currentColor",
    glow: "0 0 10px var(--primary)",
    inset: "inset 0 2px 4px #0005",
    beveled: "inset 0 1px 0 #fff8, 0 2px 3px #0004",
  };
  return (
    <span
      className="h-5 w-9 rounded-sm border bg-background"
      style={{ boxShadow: shadows[id] }}
    />
  );
}
