import type { RegistryPreset } from "@rlz/registry";

export function hexRgb(value: string) {
  const hex = value.match(/^#([0-9a-f]{6})$/i)?.[1];
  if (!hex) return undefined;
  return [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}

function relativeLuminance(rgb: readonly number[]) {
  return rgb
    .map((channel) => {
      const value = channel / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    })
    .reduce(
      (sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index]!,
      0
    );
}

export function contrastRatio(first: string, second: string) {
  const colors = [hexRgb(first), hexRgb(second)];
  if (colors.some((color) => !color)) return undefined;
  const luminances = colors.map((color) => relativeLuminance(color!));
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
}

export function accessibleForeground(background: string) {
  return (contrastRatio(background, "#ffffff") ?? 0) >
    (contrastRatio(background, "#000000") ?? 0)
    ? "#ffffff"
    : "#000000";
}

function hslHex(hue: number, saturation: number, lightness: number) {
  const s = saturation / 100;
  const l = lightness / 100;
  const a = s * Math.min(l, 1 - l);
  return `#${[0, 8, 4]
    .map((n) => {
      const k = (n + hue / 30) % 12;
      const channel = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(channel * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

export function generatePalette(accent: string, mode: "light" | "dark") {
  const channels = hexRgb(accent);
  if (!channels) return undefined;
  const rgb = channels.map((value) => value / 255);
  const [r, g, b] = rgb as [number, number, number];
  const max = Math.max(...rgb),
    min = Math.min(...rgb),
    delta = max - min;
  let hue =
    delta === 0
      ? 0
      : max === r
      ? ((g - b) / delta) % 6
      : max === g
      ? (b - r) / delta + 2
      : (r - g) / delta + 4;
  hue = (hue * 60 + 360) % 360;
  const dark = mode === "dark";
  const tone = (lightness: number, saturation = 18) =>
    hslHex(hue, delta === 0 ? 0 : saturation, lightness);
  const background = tone(dark ? 7 : 98);
  const surface = tone(dark ? 11 : 100);
  const muted = tone(dark ? 18 : 94);
  const text = tone(dark ? 96 : 10, 12);
  // Darker accents get slightly more defined outlines; brighter accents get softer ones.
  // Keep the range modest and fully neutral. Opaque grays remain predictable on every
  // surface, while components retain their existing ring opacity and focus styling.
  const definition = 1 - 2 * Math.sqrt(relativeLuminance(channels));
  const borderLightness = dark ? 26 + definition * 4 : 84 - definition * 4;
  const ringLightness = dark ? 45 + definition * 5 : 63 - definition * 5;
  return {
    "--background": background,
    "--foreground": text,
    "--card": surface,
    "--card-foreground": text,
    "--popover": surface,
    "--popover-foreground": text,
    "--input": surface,
    // Outline controls use secondary as their background: keep them on the
    // surface, rather than making them look like filled muted buttons.
    "--secondary": surface,
    "--secondary-foreground": text,
    "--accent": muted,
    "--accent-foreground": text,
    "--muted": muted,
    "--muted-foreground": tone(dark ? 73 : 40, 10),
    "--border": tone(borderLightness, 0),
    "--primary": accent,
    "--primary-foreground": accessibleForeground(accent),
    // Surface outlines and focus rings stay neutral, like the default theme.
    // More defined than borders, without picking up the primary accent.
    "--ring": tone(ringLightness, 0),
  } satisfies Record<string, string>;
}

/** Leave unrelated tokens, metadata and the other appearance untouched. */
export function applyPalette(
  preset: RegistryPreset,
  values: Record<string, string>,
  mode: "light" | "dark"
) {
  return {
    ...preset,
    colors: preset.colors.map((section) => ({
      ...section,
      tokens: section.tokens.map((token) =>
        values[token.cssVar]
          ? {
              ...token,
              [mode]: {
                ...token[mode],
                value: values[token.cssVar],
                swatch: values[token.cssVar],
              },
            }
          : token
      ),
    })),
  };
}
