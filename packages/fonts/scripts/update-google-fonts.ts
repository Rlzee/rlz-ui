import fs from "fs-extra";
import path from "path";
import type { FontInfo, GoogleFontsResponse } from "../src/types";
import "dotenv/config";

const API_KEY = process.env.GOOGLE_FONTS_API_KEY;

async function fetchFonts(url: string): Promise<GoogleFontsResponse> {
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Google Fonts API error: ${res.status}`);
  }

  return (await res.json()) as GoogleFontsResponse;
}

function isVariableFont(axes?: GoogleFontsResponse["items"][number]["axes"]) {
  return Boolean(axes && axes.length > 0);
}

async function main() {
  if (!API_KEY) {
    throw new Error("Missing GOOGLE_FONTS_API_KEY");
  }

  const baseUrl = "https://www.googleapis.com/webfonts/v1/webfonts";
  const [data, variableData] = await Promise.all([
    fetchFonts(`${baseUrl}?key=${API_KEY}`),
    fetchFonts(`${baseUrl}?capability=VF&key=${API_KEY}`),
  ]);

  const variableFamilies = new Set(
    variableData.items
      .filter((font) => isVariableFont(font.axes))
      .map((font) => font.family)
  );

  const fonts: FontInfo[] = data.items.map((font) => ({
    family: font.family,
    category: font.category,
    variants: font.variants,
    variable: variableFamilies.has(font.family),
  }));

  fonts.sort((a, b) => a.family.localeCompare(b.family));

  const outputPath =
    process.env.FONTS_OUTPUT_PATH ??
    path.resolve(process.cwd(), "src/google-fonts.ts");

  await fs.ensureDir(path.dirname(outputPath));

  const fileContent = `import type { FontInfo } from "./types";

export const GOOGLE_FONTS: FontInfo[] = ${JSON.stringify(
    fonts,
    null,
    2
  )} as const;
`;

  await fs.writeFile(outputPath, fileContent, "utf8");

  console.log(`Generated ${fonts.length} fonts -> ${outputPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
