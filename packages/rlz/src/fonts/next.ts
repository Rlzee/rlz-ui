import { createRequire } from "node:module";
import path from "path";
import fs from "fs-extra";
import { readConfig } from "@/config/read";
import type { FontInfo } from "@rlzee/fonts";
import { updateNextRootLayout } from "@/utils/update-next-layout";
import { getFontStyles, getNextImportName } from "./utils";

type AddNextFontsOptions = {
  fontSans: FontInfo;
  fontHeading: FontInfo;
  fontMono?: FontInfo;
  cwd: string;
};

type NextFontData = Record<string, { styles?: string[] }>;

function readNextFontData(cwd: string): NextFontData | undefined {
  try {
    const require = createRequire(path.join(cwd, "package.json"));
    const fontDataPath = require.resolve(
      "next/dist/compiled/@next/font/dist/google/font-data.json"
    );
    return fs.readJsonSync(fontDataPath) as NextFontData;
  } catch {
    return undefined;
  }
}

function getNextFontOptions(
  font: FontInfo,
  variable: string,
  nextFontStyles?: string[]
) {
  const styles = getFontStyles(font.variants);
  const weights = [...new Set(styles.map((style) => String(style.weight)))];
  const allowedStyles = new Set(nextFontStyles ?? ["normal"]);
  const fontStyles = [
    ...new Set(
      styles
        .map((style) => (style.italic ? "italic" : "normal"))
        .filter((style) => allowedStyles.has(style))
    ),
  ];
  const includeStyle =
    fontStyles.includes("italic") ||
    (fontStyles.length > 0 && !fontStyles.includes("normal"));

  return [
    `variable: "${variable}"`,
    `subsets: ["latin"]`,
    ...(!font.variable ? [`weight: ${JSON.stringify(weights)}`] : []),
    ...(includeStyle ? [`style: ${JSON.stringify(fontStyles)}`] : []),
  ].join(",\n  ");
}

export async function addNextFonts({
  fontSans,
  fontHeading,
  fontMono,
  cwd,
}: AddNextFontsOptions) {
  const config = readConfig(cwd);
  const rootDir = config.dirs.root;

  if (!rootDir || typeof rootDir !== "string") {
    throw new Error("Missing config.dirs.root");
  }

  const fontsDir = path.join(cwd, rootDir, "app", "fonts");
  await fs.mkdir(fontsDir, { recursive: true });

  const fontsPath = path.join(fontsDir, "fonts.ts");

  const sansImport = getNextImportName(fontSans.family);
  const headingImport = getNextImportName(fontHeading.family);
  const monoImport = fontMono ? getNextImportName(fontMono.family) : null;

  const imports = [sansImport, headingImport, monoImport].filter(Boolean);

  const uniqueImports = [...new Set(imports)];
  const nextFontData = readNextFontData(cwd);

  const content = `import { ${uniqueImports.join(
    ", "
  )} } from "next/font/google";

export const sansFont = ${sansImport}({
  ${getNextFontOptions(
    fontSans,
    "--font-sans",
    nextFontData?.[fontSans.family]?.styles
  )},
});

export const headingFont = ${headingImport}({
  ${getNextFontOptions(
    fontHeading,
    "--font-heading",
    nextFontData?.[fontHeading.family]?.styles
  )},
});

${
  fontMono && monoImport
    ? `export const monoFont = ${monoImport}({
  ${getNextFontOptions(
    fontMono,
    "--font-mono",
    nextFontData?.[fontMono.family]?.styles
  )},
});`
    : ""
}
`;

  await fs.writeFile(fontsPath, content, "utf8");

  await updateNextRootLayout({
    cwd,
    rootDir,
    fontSansExport: "sansFont",
    fontHeadingExport: "headingFont",
    fontMonoExport: monoImport ? "monoFont" : undefined,
  });
}
