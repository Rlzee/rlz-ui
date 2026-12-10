"use client";

import { useEffect, useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Button } from "@rlz/ui/components/ui/button";
import { Badge } from "@rlz/ui/components/ui/badge";
import { Popover } from "@rlz/ui/components/ui/popover";
import { ScrollArea } from "@rlz/ui/components/ui/scroll-area";
import { presetColorsAtom } from "../../state/editor-selectors";
import {
  applyPaletteRoleAtom,
  generateSimplePaletteAtom,
} from "../../state/simple-creator";
import { contrastRatio } from "../../lib/simple-palette";
import { ColorField } from "../shared/color-field";
import { SimpleSelect } from "../shared/simple-select";
import { VisualChoices, EditorHelp } from "../shared/visual-choices";
import { ColorProperties } from "./colors";

const roles = [
  { label: "Background", vars: ["--background"] },
  { label: "Surfaces", vars: ["--card", "--popover", "--input"] },
  { label: "Muted", vars: ["--muted", "--secondary", "--accent"] },
  {
    label: "Text",
    vars: ["--foreground", "--card-foreground", "--popover-foreground"],
  },
  { label: "Secondary text", vars: ["--muted-foreground"] },
  { label: "Accent", vars: ["--primary", "--ring"] },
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
      <Tabs.List className="mx-4 mb-3 shrink-0">
        <Tabs.Tab value="palette">Palette</Tabs.Tab>
        <Tabs.Tab value="tokens">Tokens</Tabs.Tab>
        <Tabs.Indicator />
      </Tabs.List>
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
            <section
              aria-label="Palette contrast"
              className="space-y-2 border-t pt-4"
            >
              <h3 className="text-xs font-medium">Contrast · normal text</h3>
              {[
                ["Body", "--foreground", "--background"],
                ["Surfaces", "--card-foreground", "--card"],
                ["Accent", "--primary-foreground", "--primary"],
              ].map(([label, foreground, background]) => {
                const ratio = contrastRatio(
                  resolved[foreground!] ?? "",
                  resolved[background!] ?? ""
                );
                return (
                  <div
                    key={label}
                    className="flex items-center justify-between text-xs"
                  >
                    <span>{label}</span>
                    <Badge
                      variant={
                        ratio === undefined || ratio >= 4.5
                          ? "secondary"
                          : "error"
                      }
                    >
                      {ratio === undefined
                        ? "Not evaluated"
                        : `${ratio.toFixed(1)}:1 · ${
                            ratio >= 4.5 ? "AA" : "Low"
                          }`}
                    </Badge>
                  </div>
                );
              })}
              <p className="text-[11px] text-muted-foreground">
                Target 4.5:1. Transparent colors and CSS expressions are not
                evaluated.
              </p>
            </section>
            <div
              aria-label="Palette example"
              className="space-y-3 rounded-lg border p-4"
              style={{
                background: values["--card"],
                color: values["--card-foreground"],
                borderColor: values["--border"],
              }}
            >
              <p className="font-semibold">Your workspace</p>
              <p
                className="text-xs"
                style={{ color: values["--muted-foreground"] }}
              >
                Manage your personal preferences.
              </p>
              <div
                className="rounded-md border px-3 py-2 text-xs"
                style={{
                  background: values["--input"],
                  borderColor: values["--border"],
                }}
              >
                name@company.com
              </div>
              <div
                className="rounded-md px-3 py-2 text-center text-xs font-medium"
                style={{
                  background: values["--primary"],
                  color: values["--primary-foreground"],
                }}
              >
                Save settings
              </div>
            </div>
          </div>
        </ScrollArea>
      </Tabs.Panel>
    </Tabs>
  );
}
