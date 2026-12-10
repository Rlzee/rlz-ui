"use client";

import { useEffect, useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Button } from "@rlz/ui/components/ui/button";
import { Popover } from "@rlz/ui/components/ui/popover";
import { ScrollArea } from "@rlz/ui/components/ui/scroll-area";
import { presetColorsAtom } from "../../state/editor-selectors";
import {
  applyPaletteRoleAtom,
  generateSimplePaletteAtom,
} from "../../state/simple-creator";
import { ColorField } from "../shared/color-field";
import { SimpleSelect } from "../shared/simple-select";
import { VisualChoices, EditorHelp } from "../shared/visual-choices";
import { ColorProperties } from "./colors";

const roles = [
  { label: "Background", vars: ["--background"] },
  {
    label: "Surfaces",
    vars: ["--card", "--popover", "--input", "--secondary"],
  },
  { label: "Muted", vars: ["--muted", "--accent"] },
  {
    label: "Text",
    vars: ["--foreground", "--card-foreground", "--popover-foreground"],
  },
  { label: "Secondary text", vars: ["--muted-foreground"] },
  { label: "Accent", vars: ["--primary"] },
  { label: "Text on accent", vars: ["--primary-foreground"] },
  { label: "Borders", vars: ["--border"] },
] as const;

/** Canvas resolves standard CSS colors, not theme-dependent expressions or alpha. */
function opaqueHex(value?: string) {
  if (
    !value ||
    /var\(|color-mix\(|currentcolor|inherit|initial|unset/i.test(value) ||
    !CSS.supports("color", value)
  )
    return undefined;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const pixel = context.getImageData(0, 0, 1, 1).data;
  return pixel[3] === 255
    ? `#${Array.from(pixel.slice(0, 3))
        .map((channel) => channel.toString(16).padStart(2, "0"))
        .join("")}`
    : undefined;
}

export function SimplePaletteProperties() {
  const colors = useAtomValue(presetColorsAtom);
  const applyRole = useSetAtom(applyPaletteRoleAtom);
  const generate = useSetAtom(generateSimplePaletteAtom);
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [seed, setSeed] = useState("#8b5cf6");
  const [generationMode, setGenerationMode] = useState("both");
  const [error, setError] = useState("");
  const [resolved, setResolved] = useState<Record<string, string>>({});
  const tokens = colors.flatMap((section) => section.tokens);
  const values = Object.fromEntries(
    tokens.map((token) => [token.cssVar, token[mode].value])
  );
  const valueKey = JSON.stringify(values);
  useEffect(() => {
    const raw = JSON.parse(valueKey) as Record<string, string>;
    setResolved(
      Object.fromEntries(
        Object.entries(raw).flatMap(([key, value]) => {
          const hex = opaqueHex(value);
          return hex ? [[key, hex]] : [];
        })
      )
    );
  }, [valueKey]);

  return (
    <Tabs defaultValue="palette" className="min-h-0 flex-1 gap-0">
      <div className="mb-3 flex shrink-0 items-center justify-between gap-3 border-y border-border/50 px-4 py-2">
        <span className="text-xs font-medium text-muted-foreground">
          Color settings
        </span>
        <Tabs.List aria-label="Color editor view" className="gap-4">
          <Tabs.Tab value="palette" className="h-7 px-0 text-xs">
            Palette
          </Tabs.Tab>
          <Tabs.Tab value="tokens" className="h-7 px-0 text-xs">
            Tokens
          </Tabs.Tab>
          <Tabs.Indicator variant="underline" />
        </Tabs.List>
      </div>
      <Tabs.Panel value="tokens" className="min-h-0 flex-1 overflow-hidden">
        <ColorProperties />
      </Tabs.Panel>
      <Tabs.Panel value="palette" className="min-h-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="space-y-5 px-4 pb-4">
            <VisualChoices
              label="Palette appearance"
              value={mode}
              options={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
              columns={2}
              onChange={(value) => setMode(value as "light" | "dark")}
            />
            <div className="space-y-2">
              {roles
                .filter(({ vars }) => values[vars[0]])
                .map(({ label, vars }) => (
                  <Popover key={label}>
                    <Popover.Trigger
                      render={
                        <Button
                          variant="outline"
                          aria-label={`Edit palette ${label.toLowerCase()}`}
                          className="h-auto w-full justify-start gap-3 px-3 py-2"
                        />
                      }
                    >
                      <span
                        className="size-8 shrink-0 rounded-md border"
                        style={{ background: values[vars[0]] }}
                      />
                      <span className="min-w-0 flex-1 text-left text-xs">
                        {label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {resolved[vars[0]] ?? "Custom"}
                      </span>
                    </Popover.Trigger>
                    <Popover.Content
                      className="w-80 space-y-3 p-3"
                      positionerProps={{ align: "end" }}
                    >
                      <Popover.Title>
                        {label} · {mode}
                      </Popover.Title>
                      <ColorField
                        value={values[vars[0]]!}
                        ariaLabel={`Palette ${label.toLowerCase()} value`}
                        onChange={(value) => applyRole(vars, mode, value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Shared semantic color. Use Tokens to style each surface
                        independently.
                      </p>
                    </Popover.Content>
                  </Popover>
                ))}
            </div>
            <section
              aria-label="Color harmony"
              className="space-y-3 border-t pt-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium">Color harmony</h3>
                <EditorHelp text="Generate related neutral surfaces and readable text from one accent. This replaces the palette roles only, not status or chart colors. Undo restores the previous palette." />
              </div>
              <ColorField
                label="Accent"
                value={seed}
                ariaLabel="Palette seed color"
                onChange={setSeed}
              />
              <SimpleSelect
                label="Generate palette for"
                value={generationMode}
                options={[
                  ["both", "Light and dark"],
                  ["light", "Light only"],
                  ["dark", "Dark only"],
                ]}
                onChange={setGenerationMode}
              />
              <Button
                size="sm"
                className="w-full"
                onClick={() => {
                  const hex = opaqueHex(seed);
                  if (!hex) {
                    setError(
                      "Choose an opaque color before generating a palette."
                    );
                    return;
                  }
                  setError("");
                  generate(hex, generationMode as "light" | "dark" | "both");
                }}
              >
                Generate palette
              </Button>
              {error && (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              )}
            </section>
          </div>
        </ScrollArea>
      </Tabs.Panel>
    </Tabs>
  );
}
