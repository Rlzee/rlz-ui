import { readConfig } from "@/config/read";
import type { FontInfo } from "@rlzee/fonts";
import path from "path";
import fs from "fs-extra";
import { updateNextRootLayout } from "@/utils/update-next-layout";
import { getFontStyles, getNextImportName } from "./utils";

type AddNextFontsOptions = {
  fontSans: FontInfo;
  fontHeading: FontInfo;
  fontMono?: FontInfo;
  cwd: string;
};

function getNextFontOptions(font: FontInfo, variable: string) {
  const styles = getFontStyles(font.variants);
  const weights = [...new Set(styles.map((style) => String(style.weight)))];
  const italics = [
    ...new Set(styles.map((style) => (style.italic ? "italic" : "normal"))),
  ];

  return [
    `variable: "${variable}"`,
    `subsets: ["latin"]`,
    ...(!font.variable ? [`weight: ${JSON.stringify(weights)}`] : []),
    ...(italics.includes("italic")
      ? [`style: ${JSON.stringify(italics)}`]
      : []),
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

  const content = `import { ${uniqueImports.join(
    ", "
  )} } from "next/font/google";

export const sansFont = ${sansImport}({
  ${getNextFontOptions(fontSans, "--font-sans")},
});

export const headingFont = ${headingImport}({
  ${getNextFontOptions(fontHeading, "--font-heading")},
});

${
  fontMono && monoImport
    ? `export const monoFont = ${monoImport}({
  ${getNextFontOptions(fontMono, "--font-mono")},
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
