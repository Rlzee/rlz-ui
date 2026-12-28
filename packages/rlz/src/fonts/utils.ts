import type { FontInfo } from "@rlz/fonts";

export function getNextImportName(family: string) {
  return family.replaceAll(" ", "_");
}

export function getFontWeights(variants: string[]) {
  const weights = new Set<number>();

  for (const variant of variants) {
    if (variant === "regular" || variant === "italic") {
      weights.add(400);
      continue;
    }

    const match = variant.match(/^(\d+)/);
    if (match) {
      weights.add(Number(match[1]));
    }
  }

  return [...weights].sort((a, b) => a - b);
}

export function buildGoogleFontImport(
  font: Pick<FontInfo, "family" | "variants">
) {
  const googleFamily = font.family.trim().replace(/\s+/g, "+");
  const weights = getFontWeights(font.variants);
  const weightsQuery = weights.length ? `:wght@${weights.join(";")}` : "";

  return `@import url("https://fonts.googleapis.com/css2?family=${googleFamily}${weightsQuery}&display=swap");`;
}
