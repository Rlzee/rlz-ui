import type { ComponentIcon, IconLibraries } from "@rlz/registry";
import { updateIcons as transformIcons } from "@rlz/preset-transform";
import type { SourceFile } from "ts-morph";
import { logger } from "@/utils/logger";
import type { IconLib } from "./libs";

type UpdateIconsProps = {
  sourceFile: SourceFile;
  iconLib: IconLib;
  icons?: ComponentIcon[];
  overrides?: Record<string, IconLibraries>;
  componentId?: string;
};

/** CLI wrapper: applies the shared Registry-driven conversion and logs skips. */
export async function updateIcons({
  sourceFile,
  iconLib,
  icons,
  overrides,
  componentId,
}: UpdateIconsProps): Promise<string[]> {
  const warnings = transformIcons({
    sourceFile,
    iconLib,
    icons,
    overrides,
    componentId,
  });
  for (const warning of warnings) {
    logger.warn(warning);
  }
  await sourceFile.save();
  return warnings;
}
