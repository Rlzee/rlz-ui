import { Command } from "commander";
import path from "node:path";

import { logger } from "@/utils/logger";
import { getPackageInfo } from "@/utils/get-package-info";
import { getFramework } from "@/utils/get-framework";
import { getTailwindInfo } from "@/utils/get-tailwind-info";
import { getTypeScriptInfo } from "@/utils/get-typescript-info";
import { getFontByFamily } from "@rlzee/fonts";
import { ICON_LIBS, type IconLib } from "@/icons/libs";
import { readPresetFile } from "@/presets/project";
import { readRegistry } from "@/utils/read-registry";
import { runInit } from "./run";

import type { RegistryPreset } from "@rlzee/registry";
import type { PresetConfig } from "@/config/types";

export const initCommand = new Command()
  .name("init")
  .description("Initialize rlz-ui")
  .option("--font-sans <font>", "Main UI font")
  .option("--font-heading <font>", "Heading font")
  .option("--font-mono <font>", "Monospace font")
  .option(
    "--icon-lib <lib>",
    `Icon library (${Object.keys(ICON_LIBS).join(", ")})`
  )
  .option(
    "--preset <preset>",
    "Path to a local JSON preset exported from the Creator"
  )
  .option(
    "--registry-version <version>",
    "Use a specific registry release instead of the latest stable release"
  )
  .action(
    async (options: {
      fontSans?: string;
      fontHeading?: string;
      fontMono?: string;
      iconLib?: IconLib;
      preset?: string;
      registryVersion?: string;
    }) => {
      try {
        const cwd = process.cwd();

        // --------------------------------
        // Project checks
        // --------------------------------

        const packageInfo = getPackageInfo(cwd, false);

        if (!packageInfo) {
          logger.error("No package.json found. Run this inside a project.");
          process.exit(1);
        }

        const frameworkInfo = getFramework(packageInfo);

        if (frameworkInfo.framework === "invalid") {
          logger.error(
            "Unsupported framework. rlz-ui supports Next.js, Vite, and React projects."
          );
          process.exit(1);
        }

        const ts = getTypeScriptInfo(cwd, packageInfo);

        if (!ts.installed) {
          logger.error("TypeScript is required to use rlz-ui.");
          process.exit(1);
        }

        if (!ts.configPath) {
          logger.error(
            "tsconfig.json not found. Please initialize TypeScript."
          );
          process.exit(1);
        }

        const tailwind = getTailwindInfo(cwd, packageInfo);

        if (!tailwind.installed) {
          logger.error("Tailwind CSS is required (v4+).");
          process.exit(1);
        }

        if (!tailwind.version || tailwind.version < 4) {
          logger.error(
            `Unsupported Tailwind version (${tailwind.rawVersion}). rlz-ui requires v4+.`
          );
          process.exit(1);
        }

        // --------------------------------
        // CLI options validation
        // --------------------------------

        if (options.fontSans && !getFontByFamily(options.fontSans)) {
          logger.error(`Unknown sans font: ${options.fontSans}`);
          process.exit(1);
        }

        if (options.fontHeading && !getFontByFamily(options.fontHeading)) {
          logger.error(`Unknown heading font: ${options.fontHeading}`);
          process.exit(1);
        }

        if (options.fontMono && !getFontByFamily(options.fontMono)) {
          logger.error(`Unknown mono font: ${options.fontMono}`);
          process.exit(1);
        }

        if (
          options.iconLib &&
          !Object.keys(ICON_LIBS).includes(options.iconLib)
        ) {
          logger.error(
            `Unknown icon library: ${options.iconLib}. Available: ${Object.keys(
              ICON_LIBS
            ).join(", ")}`
          );
          process.exit(1);
        }

        // --------------------------------
        // Preset resolution
        // --------------------------------

        let preset: RegistryPreset | undefined;
        let presetConfig: PresetConfig | undefined;

        if (options.preset !== undefined) {
          const presetInput = options.preset;

          const presetPath = path.resolve(cwd, presetInput);
          if (path.extname(presetPath).toLowerCase() !== ".json") {
            logger.error(
              "Registry presets are not available yet. Export a JSON preset from the Creator and use --preset ./my-preset.json."
            );
            process.exit(1);
          }

          preset = await readPresetFile(presetPath);
          presetConfig = {
            id: preset.id,
            name: preset.name,
            source: "path",
            path: path.relative(cwd, presetPath) || "./",
          };
        }

        // --------------------------------
        // Registry release
        // --------------------------------

        const release = await readRegistry({
          cwd,
          version: options.registryVersion,
        });

        // --------------------------------
        // Logs
        // --------------------------------

        logger.info(`Registry release: ${release.tag} (${release.commit.slice(0, 7)})`);
        logger.info(`Framework detected: ${frameworkInfo.framework}`);
        logger.info(`TypeScript v${ts.rawVersion}`);
        logger.info(`Tailwind CSS v${tailwind.rawVersion} detected.`);

        if (options.fontSans) {
          logger.info(`Sans font: ${options.fontSans}`);
        }

        if (options.fontHeading) {
          logger.info(`Heading font: ${options.fontHeading}`);
        }

        if (options.fontMono) {
          logger.info(`Mono font: ${options.fontMono}`);
        }

        if (options.iconLib) {
          logger.info(`Icon library: ${options.iconLib}`);
        }

        if (presetConfig) {
          logger.info(`Preset: ${presetConfig.name} (${presetConfig.source})`);
        }

        // --------------------------------
        // Init
        // --------------------------------

        await runInit({
          cwd,
          framework: frameworkInfo.framework,
          fontSans: options.fontSans,
          fontHeading: options.fontHeading,
          fontMono: options.fontMono,
          iconLib: options.iconLib,
          preset,
          presetConfig,
          release,
        });
      } catch (error) {
        logger.error("Initialization failed.");
        logger.error(error);
        process.exit(1);
      }
    }
  );
