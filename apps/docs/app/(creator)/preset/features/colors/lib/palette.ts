import type { RegistryPreset } from "@rlz/registry";

export type PaletteMode = "light" | "dark";
export const PALETTE_HARMONIES = [
  {
    id: "neutral",
    label: "Neutral",
    description: "Neutral surfaces with a colorful primary accent.",
  },
  {
    id: "tinted",
    label: "Tinted",
    description: "Surfaces gently tinted by the primary accent.",
  },
  {
    id: "analogous",
    label: "Analogous",
    description: "Neighboring hues for surfaces and soft accents.",
  },
  {
    id: "complementary",
    label: "Complementary",
    description:
      "An opposite soft accent, without changing your primary color.",
  },
  {
    id: "monochrome",
    label: "Monochrome",
    description: "Richer shades of the same hue.",
  },
  {
    id: "deep-black",
    label: "Deep black",
    description:
      "Black backgrounds and charcoal surfaces in Dark mode, with your primary accent intact.",
  },
] as const;
export type PaletteHarmony = (typeof PALETTE_HARMONIES)[number]["id"];
export type ResolvedPaletteColors = Partial<
  Record<PaletteMode, Record<string, string>>
>;

export const PALETTE_ROLES = [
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
  { label: "Primary", vars: ["--primary"] },
  { label: "Text on primary", vars: ["--primary-foreground"] },
  { label: "Borders", vars: ["--border"] },
] as const;

export const SEMANTIC_PALETTE_ROLES = [
  { label: "Success", vars: ["--success"] },
  { label: "Warning", vars: ["--warning"] },
  { label: "Error", vars: ["--destructive"] },
  { label: "Info", vars: ["--info"] },
] as const;

export const PALETTE_CONTRAST_PAIRS = [
  {
    label: "Text / Background",
    foreground: "--foreground",
    background: "--background",
    role: "Text",
  },
  {
    label: "Surface text / Surface",
    foreground: "--card-foreground",
    background: "--card",
    role: "Text",
  },
  {
    label: "Secondary text / Background",
    foreground: "--muted-foreground",
    background: "--background",
    role: "Secondary text",
  },
  {
    label: "Secondary text / Surface",
    foreground: "--muted-foreground",
    background: "--card",
    role: "Secondary text",
  },
  {
    label: "Text on primary / Primary",
    foreground: "--primary-foreground",
    background: "--primary",
    role: "Text on primary",
  },
] as const;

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

export function generatePalette(
  accent: string,
  mode: PaletteMode,
  harmony: PaletteHarmony = "tinted"
) {
  if (!PALETTE_HARMONIES.some(({ id }) => id === harmony)) return undefined;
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
  const surfaceHue = harmony === "analogous" ? (hue + 335) % 360 : hue;
  const surfaceSaturation =
    harmony === "neutral" || harmony === "deep-black"
      ? 0
      : harmony === "monochrome"
      ? 28
      : 18;
  const tone = (
    lightness: number,
    saturation = surfaceSaturation,
    colorHue = surfaceHue
  ) => hslHex(colorHue, delta === 0 ? 0 : saturation, lightness);
  // Achromatic seeds have no hue to rotate. Give each direction its own tonal
  // structure instead of inventing a hue or collapsing the harmonies together.
  const neutralTones = {
    neutral: { light: [98, 100, 94, 94], dark: [7, 11, 18, 18] },
    tinted: { light: [96, 98, 91, 91], dark: [9, 14, 21, 21] },
    analogous: { light: [97, 99, 92, 85], dark: [8, 13, 20, 28] },
    complementary: { light: [98, 100, 93, 24], dark: [6, 12, 19, 78] },
    monochrome: { light: [93, 97, 86, 76], dark: [4, 10, 23, 34] },
    "deep-black": { light: [99, 100, 95, 90], dark: [0, 4, 9, 14] },
  } satisfies Record<PaletteHarmony, Record<PaletteMode, number[]>>;
  const achromaticTones =
    delta === 0 || harmony === "deep-black"
      ? neutralTones[harmony][mode]
      : undefined;
  const background = tone(achromaticTones?.[0] ?? (dark ? 7 : 98));
  const surface = tone(
    achromaticTones?.[1] ??
      (dark
        ? 11
        : harmony === "neutral"
        ? 100
        : harmony === "monochrome"
        ? 98
        : 99)
  );
  const mutedLightness = achromaticTones?.[2] ?? (dark ? 18 : 94);
  const muted = tone(
    mutedLightness +
      (harmony === "neutral" || harmony === "tinted" ? (dark ? 7 : -5) : 0)
  );
  const text = tone(
    dark ? 96 : 10,
    harmony === "neutral" || harmony === "deep-black" ? 0 : 12
  );
  const softHue =
    harmony === "complementary"
      ? (hue + 180) % 360
      : harmony === "analogous"
      ? (hue + 25) % 360
      : hue;
  const softAccent =
    harmony === "neutral" || harmony === "tinted"
      ? tone(mutedLightness)
      : tone(
          achromaticTones?.[3] ?? (dark ? 22 : 90),
          harmony === "deep-black" ? 0 : 38,
          softHue
        );
  // Darker accents get slightly more defined outlines; brighter accents get softer ones.
  // Keep the range modest and fully neutral. Opaque grays remain predictable on every
  // surface, while components retain their existing ring opacity and focus styling.
  const definition = 1 - 2 * Math.sqrt(relativeLuminance(channels));
  const borderLightness = dark
    ? (harmony === "deep-black" ? 18 : 26) + definition * 4
    : 84 - definition * 4;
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
    "--accent": softAccent,
    "--accent-foreground":
      harmony === "neutral" || harmony === "tinted"
        ? text
        : accessibleForeground(softAccent),
    "--muted": muted,
    "--muted-foreground": tone(
      dark ? 73 : 40,
      harmony === "neutral" || harmony === "deep-black" ? 0 : 10
    ),
    "--border": tone(borderLightness, 0),
    "--primary": accent,
    "--primary-foreground": accessibleForeground(accent),
    // Surface outlines and focus rings stay neutral, like the default theme.
    // More defined than borders, without picking up the primary accent.
    "--ring": tone(ringLightness, 0),
  } satisfies Record<string, string>;
}

/** Only evaluate resolved, opaque colors; unknown expressions never receive a fake score. */
export function paletteContrastIssues(resolved: Record<string, string>) {
  return PALETTE_CONTRAST_PAIRS.flatMap((pair) => {
    const ratio = contrastRatio(
      resolved[pair.foreground] ?? "",
      resolved[pair.background] ?? ""
    );
    return ratio !== undefined && ratio < 4.5 ? [{ ...pair, ratio }] : [];
  });
}

/**
 * Omit locked tokens entirely, retaining their exact original values and metadata.
 * Repair unlocked foregrounds against the effective (possibly locked) backgrounds.
 * Browser-resolved colors allow HSL/OKLCH locks to work without guessing CSS expressions.
 */
export function protectPaletteColors(
  generated: Record<string, string>,
  current: Record<string, string>,
  locked: readonly string[],
  resolved: Record<string, string> = {}
) {
  const locks = new Set(locked);
  const patch = Object.fromEntries(
    Object.entries(generated).filter(([key]) => !locks.has(key))
  );
  const effective = { ...current, ...patch };
  const color = (key: string) => {
    const value = effective[key];
    return hexRgb(value ?? "")
      ? value
      : !(key in patch)
      ? resolved[key]
      : undefined;
  };
  const foregrounds: [string, string[]][] = [
    ["--foreground", ["--background"]],
    ["--card-foreground", ["--card"]],
    ["--popover-foreground", ["--popover"]],
    ["--secondary-foreground", ["--secondary"]],
    ["--accent-foreground", ["--accent"]],
    ["--primary-foreground", ["--primary"]],
    ["--muted-foreground", ["--background", "--card"]],
  ];
  for (const [foreground, backgrounds] of foregrounds) {
    if (!(foreground in patch)) continue;
    const surfaces = backgrounds.map(color);
    if (surfaces.some((surface) => !surface)) continue;
    const score = (candidate: string) =>
      Math.min(
        ...surfaces.map((surface) => contrastRatio(candidate, surface!) ?? 0)
      );
    if (score(patch[foreground]!) >= 4.5) continue;
    let best = [patch[foreground]!, "#000000", "#ffffff"].sort(
      (a, b) => score(b) - score(a)
    )[0]!;
    // Opposite locked surfaces can need a middle gray rather than black or white.
    if (surfaces.length > 1 && score(best) < 4.5) {
      for (let channel = 0; channel <= 255; channel++) {
        const candidate = `#${channel.toString(16).padStart(2, "0").repeat(3)}`;
        if (score(candidate) > score(best)) best = candidate;
      }
    }
    patch[foreground] = best;
  }
  return patch;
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
