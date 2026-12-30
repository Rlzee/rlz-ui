import { Command } from "commander";
import { confirm } from "@inquirer/prompts";
import path from "node:path";
import { logger } from "@/utils/logger";
import { readConfig } from "@/config/read";
import { readRegistry } from "@/utils/read-registry";
import { resolveDirs } from "@/config/utils";
import { installItem } from "@/utils/install-item";
import { installDependencies } from "@/utils/install-dependencies";
import { getIconLibraryDependency } from "@/icons/dependencies";
import { resolveProjectPreset } from "@/presets/project";

export const addCommand = new Command()
  .name("add")
  .description("Add an item from rlz-ui")
  .argument("<name>", "The name of the item to add")
  .option("--overwrite", "Replace the requested component if it already exists")
  .option(
    "--registry-version <version>",
    "Use a specific registry release (for example 1.0.0) instead of the latest stable release"
  )
  .action(
    async (
      name: string,
      options: { overwrite?: boolean; registryVersion?: string }
    ) => {
      const fail = (message: string) => {
        process.exitCode = 1;
        logger.error(message);
      };
      try {
        if (!name?.trim()) {
          return fail("Name cannot be empty");
        }

        const cwd = process.cwd();
        const config = readConfig(cwd);
        if (!config) return fail("Config files not found");

        const envVersion = process.env.RLZ_REGISTRY_VERSION?.trim();
        const release = await readRegistry({
          version:
            options.registryVersion ??
            (envVersion ? undefined : config.registryVersion),
        });
        const registry = release.manifest;
        logger.info(
          `Registry release: ${release.tag} (${release.commit.slice(0, 7)})`
        );

        const normalizedName = name.toLowerCase().replace(/\.(tsx?|ts?)$/, "");
        const item = registry.items[normalizedName];
        if (!item) return fail(`Item not found in registry: ${name}`);

        if (item.type === "component") {
          if (item.allowManualInstall === false) {
            return fail(
              `Item "${item.name}" cannot be installed directly via the CLI.`
            );
          }
          if (item.allowManualInstall === "deprecated") {
            return fail(
              `Item "${item.name}" is deprecated and can no longer be installed.`
            );
          }
        }

        const dirs = resolveDirs({
          dirs: config.dirs,
          cwd,
        });
        const preset = await resolveProjectPreset(cwd, config.preset, registry);

        await installDependencies(
          [getIconLibraryDependency(config.icons)],
          cwd,
          true
        );

        const outcome = await installItem({
          item,
          registry,
          release,
          dirs,
          config,
          cwd,
          preset,
          async confirmOverwrite(filePath) {
            if (options.overwrite) return true;
            if (!process.stdin.isTTY || !process.stdout.isTTY) {
              logger.info(
                "Use --overwrite to replace an existing component in non-interactive mode."
              );
              return false;
            }
            const relativePath = path.relative(cwd, filePath);
            return confirm({
              message: `"${relativePath}" already exists. Replace it with the registry version${
                preset ? " using the current preset" : ""
              }? Local changes will be lost.`,
              default: false,
            });
          },
        });

        if (outcome === "skipped") {
          logger.info(
            `Item "${normalizedName}" already exists and was left unchanged.`
          );
        } else {
          logger.success(
            `Item "${normalizedName}" ${
              outcome === "overwritten" ? "replaced" : "added"
            } successfully.`
          );
        }
      } catch (error: any) {
        logger.error(`Error adding item: ${error?.message ?? String(error)}`);
        process.exit(1);
      }
    }
  );
