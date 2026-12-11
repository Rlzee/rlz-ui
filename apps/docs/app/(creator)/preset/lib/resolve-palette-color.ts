import type { PaletteMode, ResolvedPaletteColors } from "./simple-palette";

/** Resolve only standalone, opaque CSS colors. Never guess theme expressions or alpha. */
export function resolveOpaquePaletteColor(value?: string) {
  if (
    typeof document === "undefined" ||
    typeof CSS === "undefined" ||
    !value ||
    /var\(|env\(|color-mix\(|light-dark\(|currentcolor|inherit|initial|unset/i.test(
      value
    ) ||
    /^(?:AccentColor|AccentColorText|ActiveText|ButtonBorder|ButtonFace|ButtonText|Canvas|CanvasText|Field|FieldText|GrayText|Highlight|HighlightText|LinkText|Mark|MarkText|SelectedItem|SelectedItemText|VisitedText)$/i.test(
      value.trim()
    ) ||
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

export function resolvePaletteColors(
  raw: Record<PaletteMode, Record<string, string>>
): ResolvedPaletteColors {
  return Object.fromEntries(
    (["light", "dark"] as const).map((scheme) => [
      scheme,
      Object.fromEntries(
        Object.entries(raw[scheme]).flatMap(([key, value]) => {
          const hex = resolveOpaquePaletteColor(value);
          return hex ? [[key, hex]] : [];
        })
      ),
    ])
  );
}
