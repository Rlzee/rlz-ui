"use client";

import { useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { partsOf } from "@rlz/ui/registry/resolve-capabilities";
import { Checkbox } from "@rlz/ui/components/ui/checkbox";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Button } from "@rlz/ui/components/ui/button";
import { ScrollArea } from "@rlz/ui/components/ui/scroll-area";
import { RotateCcw } from "lucide-react";
import { componentEditsAtom } from "../../state/preset-builder";
import { creatorModeAtom } from "../../state/creator-mode";
import { simpleEditorTabAtom } from "../../state/creator-tour";
import {
  applySimplePropertyAtom,
  resetSimplePropertyAtom,
  applyVisualStyleAtom,
  applyComponentColorAtom,
  COMPONENT_COLOR_CHOICES,
} from "../../state/simple-creator";
import {
  SIMPLE_PROPERTIES,
  SIMPLE_TARGETS,
  simplePropertyValue,
  simplePreciseValue,
  simplePreciseToken,
  simplePropertyCompatible,
  type SimpleProperty,
} from "../../lib/simple-creator";
import { STYLE_RECIPES, MOTION_STYLES } from "../../lib/style-recipes";
import type { GroupMember } from "../../lib/style-groups";
import { CollapsibleProperties } from "../shared/collapsible-properties";
import { SimpleSelect } from "../shared/simple-select";
import { ExactNumber } from "../shared/exact-number";
import { VisualChoices, EditorHelp } from "../shared/visual-choices";
import { SimplePaletteProperties } from "./simple-palette-properties";
import { SimpleDesignProperties } from "./simple-design-properties";
import { InfoProperties } from "./info-properties";

const controls = ["button", "input", "textarea", "select"];

export function SimpleProperties() {
  const [activeTab, setActiveTab] = useAtom(simpleEditorTabAtom);
  const setMode = useSetAtom(creatorModeAtom);
  const applyStyle = useSetAtom(applyVisualStyleAtom);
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
  const families = [...new Set(SIMPLE_TARGETS.map((target) => target.family))];
  const canRecipe =
    members.length > 0 &&
    selected.every((target) => ["control", "surface"].includes(target.kind));
  return (
    <aside
      aria-label="Simple editor"
      data-creator-tour="simple-properties"
      className="flex h-full min-h-0 w-(--creator-properties-width) shrink-0 flex-col border-l bg-background"
    >
      <header className="flex h-11 shrink-0 items-center justify-between border-b px-4">
        <h2 className="text-sm font-medium">Design editor</h2>
        <EditorHelp text="Visual choices write ordinary preset edits. Switch to Advanced any time. Undo restores changes, including recipes and generated palettes." />
      </header>
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (
            value === "design" ||
            value === "colors" ||
            value === "components" ||
            value === "info"
          )
            setActiveTab(value);
        }}
        className="min-h-0 flex-1 gap-0"
      >
        <Tabs.List className="mx-3 my-2 shrink-0">
          <Tabs.Tab value="design">Design</Tabs.Tab>
          <Tabs.Tab value="colors">Colors</Tabs.Tab>
          <Tabs.Tab value="components">Components</Tabs.Tab>
          <Tabs.Tab value="info">Info</Tabs.Tab>
          <Tabs.Indicator />
        </Tabs.List>
        <Tabs.Panel
          value="design"
          data-creator-tour="simple-design"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <SimpleDesignProperties />
          </ScrollArea>
        </Tabs.Panel>
        <Tabs.Panel
          value="colors"
          data-creator-tour="simple-colors"
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <SimplePaletteProperties />
        </Tabs.Panel>
        <Tabs.Panel
          value="info"
          data-creator-tour="simple-info"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <InfoProperties />
          </ScrollArea>
        </Tabs.Panel>
        <Tabs.Panel
          value="components"
          data-creator-tour="simple-components"
          className="min-h-0 flex-1 overflow-hidden"
        >
          <ScrollArea className="h-full">
            <div className="space-y-4 px-4 pb-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium">Component selection</h3>
                <EditorHelp text="Choose one component to edit its parts, or several to share a visual style. Dimensions are hidden when the selected kinds are incompatible." />
              </div>
              <div
                role="group"
                aria-label="Component selection shortcuts"
                className="flex flex-wrap gap-1"
              >
                {[
                  {
                    label: "Controls",
                    values: SIMPLE_TARGETS.filter(
                      (target) => target.family === "Controls"
                    ).map((target) => target.component),
                  },
                  {
                    label: "Surfaces",
                    values: SIMPLE_TARGETS.filter(
                      (target) => target.family === "Surfaces"
                    ).map((target) => target.component),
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
              <ScrollArea className="h-56">
                {families.map((family) => (
                  <CollapsibleProperties
                    key={family}
                    name={family}
                    defaultOpen={family === "Controls" || family === "Surfaces"}
                  >
                    <div className="grid grid-cols-2 gap-1.5 py-2">
                      {SIMPLE_TARGETS.filter(
                        (target) => target.family === family
                      ).map((target) => (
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
                  </CollapsibleProperties>
                ))}
              </ScrollArea>
              <p role="status" className="text-xs text-muted-foreground">
                {members.length
                  ? `${members.length} ${
                      single ? "component" : "components"
                    } selected`
                  : "Select at least one component to start."}
              </p>
              {single && (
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
              )}
              <section className="space-y-2 border-t pt-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium">Quick styles</h3>
                  <EditorHelp text="Apply a coordinated base style to the selection, then customize it. Layout, size variants and interaction states are preserved. Available for controls and surfaces." />
                </div>
                <VisualChoices
                  label="Quick styles"
                  action
                  disabled={!canRecipe}
                  options={STYLE_RECIPES.map(({ id, label }) => ({
                    value: id,
                    label,
                    preview: <RecipeSample id={id} />,
                  }))}
                  onChange={(id) => applyStyle(members, { kind: "recipe", id })}
                />
              </section>
              {(["Layout", "Shape & effects", "Typography"] as const).map(
                (group) => (
                  <CollapsibleProperties
                    key={group}
                    name={group}
                    defaultOpen={group !== "Typography"}
                  >
                    <div className="space-y-4 px-1 pb-4 pt-2">
                      {SIMPLE_PROPERTIES.filter(
                        (property) =>
                          property.group === group &&
                          simplePropertyCompatible(property, members)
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
              <CollapsibleProperties name="Colors">
                <ComponentColors members={members} />
              </CollapsibleProperties>
              <CollapsibleProperties name="Motion">
                <div className="py-2">
                  <VisualChoices
                    label="Component motion"
                    action
                    disabled={!members.length}
                    options={MOTION_STYLES.map(({ id, label }) => ({
                      value: id,
                      label,
                    }))}
                    onChange={(id) =>
                      applyStyle(members, { kind: "motion", id })
                    }
                  />
                </div>
              </CollapsibleProperties>
            </div>
          </ScrollArea>
        </Tabs.Panel>
      </Tabs>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2">
        <span className="text-xs text-muted-foreground">
          Need more control?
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
  const [customRequested, setCustomRequested] = useState(false);
  const value = simplePropertyValue(edits, members, property.prefix);
  const exact = simplePreciseValue(property, value);
  const known = property.options.some(([option]) => option === value);
  const custom =
    !!property.precise && (customRequested || (exact !== null && !known));
  const values = members.map((member) =>
    simplePropertyValue(edits, [member], property.prefix)
  );
  const mixed = new Set(values).size > 1;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium">{property.label}</span>
        <Button
          variant="ghost"
          size="icon-sm"
          className="size-6"
          aria-label={`Restore ${property.label.toLowerCase()}`}
          title="Restore each component's original value"
          disabled={!members.length}
          onClick={() => {
            reset(members, property.prefix);
            setCustomRequested(false);
          }}
        >
          <RotateCcw className="size-3" />
        </Button>
      </div>
      <VisualChoices
        label={`Shared ${property.label.toLowerCase()}`}
        value={custom ? "__custom" : known ? value : undefined}
        disabled={!members.length}
        options={[
          ...property.options.map(([value, label]) => ({ value, label })),
          ...(property.precise ? [{ value: "__custom", label: "Custom" }] : []),
        ]}
        onChange={(value) => {
          setCustomRequested(value === "__custom");
          if (value !== "__custom") apply(members, property.prefix, value);
        }}
      />
      {mixed && (
        <p className="text-[11px] text-muted-foreground">
          Mixed values across selected components.
        </p>
      )}
      {custom && property.precise && (
        <div className="flex items-center justify-end">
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

function ComponentColors({ members }: { members: GroupMember[] }) {
  const apply = useSetAtom(applyComponentColorAtom);
  const labels = { bg: "Background", text: "Foreground", border: "Border" };
  return (
    <div className="space-y-3 py-2">
      {(
        Object.keys(
          COMPONENT_COLOR_CHOICES
        ) as (keyof typeof COMPONENT_COLOR_CHOICES)[]
      ).map((channel) => (
        <div key={channel} className="space-y-2">
          <span className="text-xs">{labels[channel]}</span>
          <VisualChoices
            label={`Component ${labels[channel].toLowerCase()} color`}
            action
            disabled={!members.length}
            options={COMPONENT_COLOR_CHOICES[channel].map(([value, label]) => ({
              value,
              label,
            }))}
            onChange={(value) => apply(members, channel, value)}
          />
        </div>
      ))}
      <p className="text-[11px] text-muted-foreground">
        Uses your palette. Tokens can be customized in Colors.
      </p>
    </div>
  );
}

function RecipeSample({ id }: { id: string }) {
  return (
    <span
      className="flex h-6 w-10 items-center justify-center border text-[10px]"
      style={{
        borderRadius: ["brutal", "terminal"].includes(id) ? 0 : 6,
        borderWidth: id === "brutal" ? 2 : 1,
        boxShadow:
          id === "brutal"
            ? "2px 2px 0 currentColor"
            : id === "soft"
            ? "0 2px 4px #0002"
            : undefined,
        fontFamily: id === "terminal" ? "monospace" : undefined,
        background:
          id === "gradient"
            ? "linear-gradient(135deg, var(--primary), var(--muted))"
            : id === "soft"
            ? "var(--accent)"
            : "var(--background)",
        color:
          id === "terminal"
            ? "var(--primary)"
            : id === "gradient"
            ? "var(--primary-foreground)"
            : "var(--foreground)",
        opacity: id === "glass" ? 0.65 : 1,
      }}
    >
      Aa
    </span>
  );
}
