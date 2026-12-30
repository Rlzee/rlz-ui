import type { rlzConfig } from "@/config/types";
import { removeUseClient } from "./remove-use-client";
import { updateIcons } from "../icons/update";
import { defaultUiComponentsAliases } from "@/config/constants";
import { SourceFile } from "ts-morph";
import { updateAliases } from "./update-aliases";
import type {
  ComponentIcon,
  IconLibraries,
  PresetComponentCustomization,
} from "@rlzee/registry";
import { transformPresetComponent } from "@rlzee/preset-transform";
import { logger } from "./logger";

type UpdateComponentParams = {
  sourceFile: SourceFile;
  config: rlzConfig;
  componentId: string;
  customization?: PresetComponentCustomization;
  componentEdits?: Record<string, PresetComponentCustomization>;
  icons?: ComponentIcon[];
  iconOverrides?: Record<string, IconLibraries>;
};

export async function UpdateComponent({
  sourceFile,
  config,
  componentId,
  customization,
  componentEdits,
  icons,
  iconOverrides,
}: UpdateComponentParams): Promise<void> {
  if (config.framework === "vite") {
    removeUseClient(sourceFile);
  }

  await updateIcons({
    sourceFile,
    iconLib: config.icons,
    icons,
    overrides: iconOverrides,
    componentId,
  });

  const { variants: skippedVariants, parts: skippedParts } =
    transformPresetComponent(
      sourceFile,
      componentId,
      customization,
      componentEdits
    );
  if (skippedVariants.length) {
    logger.warn(
      `Some preset variant changes were not applied to ${componentId}: ${skippedVariants.join(
        "; "
      )}.`
    );
  }

  if (skippedParts.length) {
    logger.warn(
      `Preset classes not applied to ${componentId}: unsupported parts or source layout (${skippedParts.join(
        ", "
      )}).`
    );
  }
  const unsupportedProps = Object.keys(customization?.props ?? {}).filter(
    (prop) => !Object.hasOwn(customization?.variants ?? {}, prop)
  );
  if (unsupportedProps.length) {
    logger.warn(
      `Preset prop overrides for ${componentId} are not supported: ${unsupportedProps.join(
        ", "
      )}.`
    );
  }

  updateAliases({ sourceFile, config });
  await sourceFile.save();
  // logger.info(`Updated component file: ${filePath}`);
}
