import { getFontByFamily } from "@rlzee/fonts";
import type { RegistryPreset } from "@rlzee/registry";

/** Request only known Google Fonts, with the weights actually offered by each family. */
export function previewFontUrls(
  typography: NonNullable<RegistryPreset["recommendations"]>["typography"]
) {
  const families = new Set(
    [
      typography?.fontHeading,
      typography?.fontSans,
      typography?.fontMono,
    ].filter((family): family is string => !!family)
  );
  return [...families].flatMap((family) => {
    const font = getFontByFamily(family);
    if (!font) return [];
    const weights = [
      ...new Set(
        font.variants.flatMap((variant) => {
          if (variant === "regular") return [400];
          return /^\d+$/.test(variant) ? [Number(variant)] : [];
        })
      ),
    ].sort((a, b) => a - b);
    const query = encodeURIComponent(font.family).replace(/%20/g, "+");
    return [
      `https://fonts.googleapis.com/css2?family=${query}${
        weights.length ? `:wght@${weights.join(";")}` : ""
      }&display=swap`,
    ];
  });
}
