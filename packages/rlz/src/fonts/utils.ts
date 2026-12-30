import type { FontInfo } from "@rlzee/fonts";

export function getNextImportName(family: string) {
  return family.replaceAll(" ", "_");
}

type FontStyle = {
  italic: boolean;
  weight: number;
};

export function getFontStyles(variants: string[]) {
  const styles = new Map<string, FontStyle>();

  for (const variant of variants) {
    let style: FontStyle;

    if (variant === "regular") {
      style = { italic: false, weight: 400 };
    } else if (variant === "italic") {
      style = { italic: true, weight: 400 };
    } else {
      const match = variant.match(/^(\d+)(italic)?$/);
      if (!match) continue;

      style = { italic: Boolean(match[2]), weight: Number(match[1]) };
    }

    styles.set(`${Number(style.italic)}-${style.weight}`, style);
  }

  return [...styles.values()].sort(
    (a, b) => Number(a.italic) - Number(b.italic) || a.weight - b.weight
  );
}

export function getFontWeights(variants: string[]) {
  return [
    ...new Set(
      getFontStyles(variants)
        .filter((style) => !style.italic)
        .map((style) => style.weight)
    ),
  ];
}

export function buildGoogleFontImport(
  font: Pick<FontInfo, "family" | "variants">
) {
  const googleFamily = font.family.trim().replace(/\s+/g, "+");
  const styles = getFontStyles(font.variants);
  const hasItalic = styles.some((style) => style.italic);
  const axisQuery = !styles.length
    ? ""
    : hasItalic
    ? `:ital,wght@${styles
        .map((style) => `${Number(style.italic)},${style.weight}`)
        .join(";")}`
    : `:wght@${styles.map((style) => style.weight).join(";")}`;

  return `@import url("https://fonts.googleapis.com/css2?family=${googleFamily}${axisQuery}&display=swap");`;
}
