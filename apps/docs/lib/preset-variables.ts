import type { RegistryPreset } from "@rlz/registry";
import { shadowPrimitives } from "../app/(creator)/preset/lib/preset-shadows";

export function safe(value: string) {
  return value.replace(/[{}<>;]/g, "");
}

export function fontFamily(value: string, fallback = "sans-serif") {
  const name = safe(value.trim());
  return /["']|^var\(/.test(name) ? name : `"${name}", ${fallback}`;
}

/** Shared by the Creator and homepage: the demo renders the preset it exports. */
export function presetVariables(preset: RegistryPreset, isDark: boolean): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const section of preset.colors) {
    for (const token of section.tokens) {
      vars[token.cssVar.replace(/^--/, "")] = safe(
        (isDark ? token.dark.value : token.light.value).trim()
      );
    }
  }
  const settled = (value: number | undefined, unit: string) =>
    Number.isFinite(value) ? `${value}${unit}` : "";
  Object.assign(vars, {
    radius: settled(preset.base.layout.radius, "rem"),
    spacing: settled(preset.base.layout.spacing, "rem"),
    "tracking-normal": settled(preset.base.typography.letterSpacing, "em"),
  });
  const typography = preset.recommendations?.typography;
  if (typography?.fontSans) vars["font-sans"] = fontFamily(typography.fontSans);
  if (typography?.fontHeading) vars["font-heading"] = fontFamily(typography.fontHeading);
  if (typography?.fontMono) vars["font-mono"] = fontFamily(typography.fontMono, "monospace");
  if (preset.base.shadows) {
    for (const [cssVar, value] of Object.entries(shadowPrimitives(preset.base.shadows))) {
      vars[cssVar.replace(/^--/, "")] = safe(value);
    }
  }
  return vars;
}
