"use client";

import { useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { Slider } from "@rlz/ui/components/ui/slider";
import { NumberField } from "@rlz/ui/components/ui/number-field";
import { Checkbox } from "@rlz/ui/components/ui/checkbox";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Badge } from "@rlz/ui/components/ui/badge";
import { Button } from "@rlz/ui/components/ui/button";
import { ScrollArea } from "@rlz/ui/components/ui/scroll-area";
import { RotateCcw } from "lucide-react";
import {
  componentEditsAtom,
  presetBuilderAtom,
} from "../../state/preset-builder";
import { creatorModeAtom } from "../../state/creator-mode";
import {
  applySimplePropertyAtom,
  resetSimplePropertyAtom,
} from "../../state/simple-creator";
import {
  SIMPLE_PROPERTIES,
  SIMPLE_TARGETS,
  simplePropertyValue,
  simplePreciseValue,
  simplePreciseToken,
  type SimpleProperty,
} from "../../lib/simple-creator";
import type { GroupMember } from "../../lib/style-groups";
import { CollapsibleProperties } from "../shared/collapsible-properties";
import { SimpleSelect } from "../shared/simple-select";
import { ColorProperties } from "./colors";
import { TypographyFontFields } from "./typography-font-fields";
import { InfoProperties } from "./info-properties";

const controls = ["button", "input", "textarea", "select"];

export function SimpleProperties() {
  const [preset, setPreset] = useAtom(presetBuilderAtom);
  const setMode = useSetAtom(creatorModeAtom);
  const [targets, setTargets] = useState<string[]>(controls);
  const [part, setPart] = useState<string>();
  const selected = SIMPLE_TARGETS.filter((item) =>
    targets.includes(item.component)
  );
  const single = selected.length === 1 ? selected[0] : undefined;
  const parts = single ? partsOf(single.component) : [];
  const activePart = parts.some((item) => item.name === part)
    ? part!
    : single?.part;
  const members: GroupMember[] = single
    ? [{ component: single.component, part: activePart! }]
    : selected;
  const choose = (next: string[]) => {
    setTargets(next);
    setPart(undefined);
  };
  const updateLayout = (key: "radius" | "spacing", value: number) =>
    setPreset((current) => ({
      ...current,
      base: {
        ...current.base,
        layout: { ...current.base.layout, [key]: value / 16 },
      },
    }));

  return (
    <aside
      aria-label="Simple editor"
      className="flex h-full min-h-0 w-(--creator-properties-width) shrink-0 flex-col border-l bg-background"
    >
      <header className="space-y-2 border-b p-4">
        <Badge variant="secondary">Visual editor</Badge>
        <h2 className="text-xl font-semibold tracking-tight">Make it yours.</h2>
        <p className="text-xs text-muted-foreground">
          Start with the overall feel, then fine-tune one component or several
          together. No classes needed.
        </p>
      </header>
      <Tabs defaultValue="design" className="min-h-0 flex-1 gap-0">
        <Tabs.List className="mx-4 my-3 shrink-0">
          <Tabs.Tab value="design">Design</Tabs.Tab>
          <Tabs.Tab value="colors">Colors</Tabs.Tab>
          <Tabs.Tab value="components">Components</Tabs.Tab>
          <Tabs.Tab value="info">Info</Tabs.Tab>
          <Tabs.Indicator />
        </Tabs.List>
        <Tabs.Panel value="design" className="min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="space-y-5 px-4 pb-5">
              <section aria-labelledby="simple-global" className="space-y-5">
                <div>
                  <h3 id="simple-global" className="text-sm font-medium">
                    Overall feel
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Shared values across your interface. Existing component
                    overrides stay in place.
                  </p>
                </div>
                {(
                  [
                    {
                      key: "spacing",
                      label: "Spacing",
                      max: 12,
                      step: 0.1,
                      low: "Compact",
                      high: "Airy",
                    },
                    {
                      key: "radius",
                      label: "Roundness",
                      max: 32,
                      step: 0.5,
                      low: "Sharp",
                      high: "Rounded",
                    },
                  ] as const
                ).map((field) => (
                  <div key={field.key} className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs">{field.label}</span>
                      <ExactNumber
                        label={`Global ${field.label.toLowerCase()} in pixels`}
                        value={Number(
                          (preset.base.layout[field.key] * 16).toFixed(2)
                        )}
                        min={0}
                        max={Math.max(
                          field.max,
                          preset.base.layout[field.key] * 16
                        )}
                        step={field.step}
                        unit="px"
                        onChange={(value) => updateLayout(field.key, value)}
                      />
                    </div>
                    <Slider
                      aria-label={`Global ${field.label.toLowerCase()}`}
                      min={0}
                      max={Math.max(
                        field.max,
                        preset.base.layout[field.key] * 16
                      )}
                      step={field.step}
                      value={preset.base.layout[field.key] * 16}
                      onValueChange={(value) =>
                        updateLayout(
                          field.key,
                          Array.isArray(value) ? value[0] : value
                        )
                      }
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{field.low}</span>
                      <span>{field.high}</span>
                    </div>
                  </div>
                ))}
              </section>
              <section
                aria-labelledby="simple-typography"
                className="space-y-4 border-t pt-4"
              >
                <div>
                  <h3 id="simple-typography" className="text-sm font-medium">
                    Typography
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choose fonts for your whole interface. Size, weight and line
                    height can be customized in Components.
                  </p>
                </div>
                <TypographyFontFields />
                <div className="flex items-center justify-between gap-3">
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
            </div>
          </ScrollArea>
        </Tabs.Panel>
        <Tabs.Panel value="colors" className="min-h-0 flex-1 overflow-hidden">
          <ColorProperties />
        </Tabs.Panel>
        <Tabs.Panel value="info" className="min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="px-4 pb-5">
              <h3 className="text-sm font-medium">Preset info</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Give your preset a name and a description. These are included in
                your export.
              </p>
              <InfoProperties />
            </div>
          </ScrollArea>
        </Tabs.Panel>
        <Tabs.Panel
          value="components"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <div className="space-y-4 px-4 pb-5">
              <div>
                <h3 className="text-sm font-medium">
                  What do you want to customize?
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose one for detail, or several to keep them consistent.
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: "Controls", values: controls },
                  {
                    label: "Surfaces",
                    values: ["card", "dialog", "popover", "menu"],
                  },
                  {
                    label: "All",
                    values: SIMPLE_TARGETS.map((target) => target.component),
                  },
                  { label: "None", values: [] },
                ].map(({ label, values }) => (
                  <Button
                    key={label}
                    size="sm"
                    variant="outline"
                    onClick={() => choose(values)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SIMPLE_TARGETS.map((target) => (
                  <label
                    key={target.component}
                    className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-xs has-data-checked:border-primary/50 has-data-checked:bg-primary/5"
                  >
                    <Checkbox
                      checked={targets.includes(target.component)}
                      onCheckedChange={(checked) =>
                        choose(
                          checked
                            ? [...targets, target.component]
                            : targets.filter(
                                (item) => item !== target.component
                              )
                        )
                      }
                    />
                    {target.label}
                  </label>
                ))}
              </div>
              <p role="status" className="text-xs text-muted-foreground">
                {members.length
                  ? `${members.length} ${
                      single ? "component" : "components"
                    } selected · Changes apply only to this selection.`
                  : "Select at least one component to start."}
              </p>
              {single && (
                <div className="space-y-2 rounded-md bg-muted/30 p-3">
                  <span className="text-xs font-medium">Part to customize</span>
                  <SimpleSelect
                    label="Component part"
                    value={activePart}
                    options={parts.map((item) => [
                      item.name,
                      item.name === single.part
                        ? `${item.name} · Main surface`
                        : item.name.replace(/([a-z])([A-Z])/g, "$1 $2"),
                    ])}
                    onChange={setPart}
                  />
                </div>
              )}
              {(["Layout", "Shape & effects", "Typography"] as const).map(
                (group) => (
                  <CollapsibleProperties
                    key={group}
                    name={group}
                    defaultOpen={group !== "Typography"}
                  >
                    <div className="space-y-4 px-1 pb-4 pt-2">
                      {SIMPLE_PROPERTIES.filter(
                        (property) => property.group === group
                      ).map((property) => (
                        <PropertyControl
                          key={property.prefix}
                          property={property}
                          members={members}
                        />
                      ))}
                    </div>
                  </CollapsibleProperties>
                )
              )}
              <p className="text-xs text-muted-foreground">
                Quick choices follow your design scale. Exact values use the
                unit shown. Size variants and interaction states keep their own
                rules.
              </p>
            </div>
          </ScrollArea>
        </Tabs.Panel>
      </Tabs>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t p-3">
        <span className="text-xs text-muted-foreground">
          Need variants or states?
        </span>
        <Button size="sm" variant="ghost" onClick={() => setMode("advanced")}>
          Advanced editor →
        </Button>
      </footer>
    </aside>
  );
}

function PropertyControl({
  property,
  members,
}: {
  property: SimpleProperty;
  members: GroupMember[];
}) {
  const edits = useAtomValue(componentEditsAtom);
  const apply = useSetAtom(applySimplePropertyAtom);
  const reset = useSetAtom(resetSimplePropertyAtom);
  const value = simplePropertyValue(edits, members, property.prefix);
  const exact = simplePreciseValue(property, value);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">{property.label}</span>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Restore ${property.label.toLowerCase()}`}
          title="Restore each component's original value"
          disabled={!members.length}
          onClick={() => reset(members, property.prefix)}
        >
          <RotateCcw className="size-3" />
        </Button>
      </div>
      <SimpleSelect
        label={`Shared ${property.label.toLowerCase()}`}
        value={value}
        options={property.options}
        placeholder={
          exact !== null
            ? `Custom · ${exact}${property.precise!.unit}`
            : "Current / mixed styles"
        }
        disabled={!members.length}
        onChange={(next) => apply(members, property.prefix, next)}
      />
      {property.precise && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Exact value</span>
          <ExactNumber
            label={`Exact ${property.label.toLowerCase()}`}
            value={exact}
            {...property.precise}
            disabled={!members.length}
            onChange={(number) => {
              const token = simplePreciseToken(property, number);
              if (token) apply(members, property.prefix, token);
            }}
          />
        </div>
      )}
    </div>
  );
}

function ExactNumber({
  label,
  value,
  unit,
  onChange,
  ...props
}: {
  label: string;
  value: number | null;
  unit: string;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <NumberField
        value={value}
        {...props}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <NumberField.Group className="w-32">
          <NumberField.Decrement
            aria-label={`Decrease ${label.toLowerCase()}`}
            className="h-8 px-1.5"
          />
          <NumberField.Input
            aria-label={label}
            placeholder="Custom"
            className="h-8 min-w-0 px-1 text-xs"
          />
          <NumberField.Increment
            aria-label={`Increase ${label.toLowerCase()}`}
            className="h-8 px-1.5"
          />
        </NumberField.Group>
      </NumberField>
      <span className="w-4 text-xs text-muted-foreground">{unit}</span>
    </div>
  );
}
