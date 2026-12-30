"use client";

import { useCallback, useEffect, useState } from "react";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useTheme } from "next-themes";
import { Tabs } from "@rlzee/ui/components/ui/tabs";
import { Button } from "@rlzee/ui/components/ui/button";
import { Switch } from "@rlzee/ui/components/ui/switch";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { presetColorsAtom } from "@creator/core/state/editor-selectors";
import {
  applyPaletteRoleAtom,
  generateSimplePaletteAtom,
} from "@creator/features/colors/state/palette-actions";
import {
  paletteEditModeAtom,
  paletteHarmonyAtom,
  paletteLocksAtom,
  paletteSeedAtom,
  paletteSyncPreviewAtom,
  setPaletteLockAtom,
} from "@creator/features/colors/state/palette-controls";
import {
  generatePalette,
  PALETTE_HARMONIES,
  PALETTE_ROLES,
  SEMANTIC_PALETTE_ROLES,
  PALETTE_CONTRAST_PAIRS,
  paletteContrastIssues,
  type PaletteMode,
  type ResolvedPaletteColors,
} from "@creator/features/colors/lib/palette";
import {
  resolveOpaquePaletteColor,
  resolvePaletteColors,
} from "@creator/features/colors/lib/resolve-palette-color";
import { ColorField } from "@creator/shared/components/color-field";
import { SimpleSelect } from "@creator/shared/components/simple-select";
import { VisualChoices, EditorHelp } from "@creator/shared/components/visual-choices";
import { CollapsibleProperties } from "@creator/shared/components/collapsible-properties";
import { ColorProperties } from "@creator/features/colors/components/tokens";
import { PaletteColorRow } from "./palette-color-row";

export function PaletteProperties() {
  const colors = useAtomValue(presetColorsAtom);
  const applyRole = useSetAtom(applyPaletteRoleAtom);
  const generate = useSetAtom(generateSimplePaletteAtom);
  const locks = useAtomValue(paletteLocksAtom);
  const setLock = useSetAtom(setPaletteLockAtom);
  const [harmony, setHarmony] = useAtom(paletteHarmonyAtom);
  const [seed, setSeed] = useAtom(paletteSeedAtom);
  const [localMode, setLocalMode] = useAtom(paletteEditModeAtom);
  const [sync, setSync] = useAtom(paletteSyncPreviewAtom);
  const { resolvedTheme, setTheme } = useTheme();
  const previewMode: PaletteMode = resolvedTheme === "dark" ? "dark" : "light";
  const mode = sync ? previewMode : localMode;
  const followEditingMode = useCallback(
    (next: PaletteMode) => {
      setLocalMode(next);
      if (sync && previewMode !== next) setTheme(next);
    },
    [setLocalMode, sync, previewMode, setTheme]
  );
  const [generationMode, setGenerationMode] = useState("both");
  const [error, setError] = useState("");
  const [resolved, setResolved] = useState<ResolvedPaletteColors>({});
  const [resolvedSeed, setResolvedSeed] = useState<string>();
  const tokens = colors.flatMap((section) => section.tokens);
  const values = Object.fromEntries(
    tokens.map((token) => [token.cssVar, token[mode].value])
  );
  const valueKey = JSON.stringify(
    Object.fromEntries(
      (["light", "dark"] as const).map((scheme) => [
        scheme,
        Object.fromEntries(
          tokens.map((token) => [token.cssVar, token[scheme].value])
        ),
      ])
    )
  );
  useEffect(() => {
    setResolved(resolvePaletteColors(JSON.parse(valueKey)));
  }, [valueKey]);
  useEffect(() => setResolvedSeed(resolveOpaquePaletteColor(seed)), [seed]);
  const currentResolved = resolved[mode] ?? {};
  const issues = paletteContrastIssues(currentResolved);
  const unresolved = PALETTE_CONTRAST_PAIRS.some(
    (pair) =>
      values[pair.foreground] &&
      values[pair.background] &&
      (!currentResolved[pair.foreground] || !currentResolved[pair.background])
  );
  const lockedCount = (scheme: PaletteMode) =>
    PALETTE_ROLES.filter(({ vars }) => {
      const present = vars.filter((key) => Object.hasOwn(values, key));
      return (
        present.length > 0 &&
        present.every((key) => locks[scheme].includes(key))
      );
    }).length;
  const semantics = SEMANTIC_PALETTE_ROLES.filter(({ vars }) =>
    Object.hasOwn(values, vars[0])
  );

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
        <ColorProperties onModeFocus={followEditingMode} />
      </Tabs.Panel>
      <Tabs.Panel value="palette" className="min-h-0 flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="space-y-5 px-4 pb-4">
            <div className="space-y-3">
              <VisualChoices
                label="Palette appearance"
                value={mode}
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
                columns={2}
                onChange={(value) => {
                  setLocalMode(value as PaletteMode);
                  if (sync) setTheme(value);
                }}
              />
              <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
                Sync with preview
                <Switch
                  aria-label="Sync palette with preview"
                  checked={sync}
                  onCheckedChange={(checked) => {
                    if (checked) setTheme(localMode);
                    else setLocalMode(previewMode);
                    setSync(checked);
                  }}
                />
              </label>
              {!sync && mode !== previewMode && (
                <p className="text-[11px] text-muted-foreground">
                  Editing {mode} · Preview is {previewMode}.
                </p>
              )}
            </div>
            <div className="space-y-2">
              {PALETTE_ROLES.filter(({ vars }) =>
                vars.some((key) => Object.hasOwn(values, key))
              ).map(({ label, vars }) => {
                const present = vars.filter((key) =>
                  Object.hasOwn(values, key)
                );
                const first = present[0]!;
                return (
                  <PaletteColorRow
                    key={label}
                    label={label}
                    value={values[first]!}
                    hex={currentResolved[first]}
                    mode={mode}
                    locked={present.every((key) => locks[mode].includes(key))}
                    onLockChange={(locked) => setLock(mode, present, locked)}
                    onChange={(value) => applyRole(present, mode, value)}
                    issues={issues.filter((issue) => issue.role === label)}
                  />
                );
              })}
              {!!(lockedCount("light") || lockedCount("dark")) && (
                <p role="status" className="text-[11px] text-muted-foreground">
                  {lockedCount("light")} locked in Light · {lockedCount("dark")}{" "}
                  in Dark. These colors are kept during generation.
                </p>
              )}
              {unresolved && (
                <p className="text-[11px] text-muted-foreground">
                  Contrast cannot be checked for some custom expressions or
                  transparent colors.
                </p>
              )}
            </div>
            {!!semantics.length && (
              <CollapsibleProperties name="Semantic colors">
                <div className="space-y-2 py-2">
                  {semantics.map(({ label, vars }) => {
                    const foreground = `${vars[0]}-foreground`;
                    return (
                      <PaletteColorRow
                        key={label}
                        label={label}
                        value={values[vars[0]]!}
                        hex={currentResolved[vars[0]]}
                        mode={mode}
                        onChange={(value) => applyRole(vars, mode, value)}
                        foreground={
                          values[foreground]
                            ? {
                                value: values[foreground]!,
                                onChange: (value) =>
                                  applyRole([foreground], mode, value),
                              }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              </CollapsibleProperties>
            )}
            <section
              aria-label="Color harmony"
              className="space-y-3 border-t pt-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium">Color harmony</h3>
                <EditorHelp text="Choose a direction, then generate. Locks protect each appearance separately. Status and chart colors stay unchanged. Unlocked text colors adapt to preserved backgrounds when they can be evaluated. Undo restores the palette." />
              </div>
              <ColorField
                label="Primary"
                value={seed}
                ariaLabel="Palette seed color"
                onChange={setSeed}
              />
              <VisualChoices
                label="Color harmony"
                value={harmony}
                options={PALETTE_HARMONIES.map(({ id, label }) => {
                  const palette = resolvedSeed
                    ? generatePalette(resolvedSeed, mode, id)
                    : undefined;
                  return {
                    value: id,
                    label,
                    preview: (
                      <span className="flex gap-0.5">
                        {(
                          [
                            "--background",
                            "--card",
                            "--accent",
                            "--primary",
                          ] as const
                        ).map((key) => (
                          <span
                            key={key}
                            className="size-3 rounded-sm border"
                            style={{ background: palette?.[key] }}
                          />
                        ))}
                      </span>
                    ),
                  };
                })}
                onChange={(value) => {
                  const option = PALETTE_HARMONIES.find(
                    ({ id }) => id === value
                  );
                  if (option) setHarmony(option.id);
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                {
                  PALETTE_HARMONIES.find(({ id }) => id === harmony)
                    ?.description
                }
              </p>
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
                  const hex = resolveOpaquePaletteColor(seed);
                  if (!hex) {
                    setError(
                      "Choose an opaque color before generating a palette."
                    );
                    return;
                  }
                  setError("");
                  generate(hex, generationMode as PaletteMode | "both", {
                    harmony,
                    resolved: resolvePaletteColors(JSON.parse(valueKey)),
                  });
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
