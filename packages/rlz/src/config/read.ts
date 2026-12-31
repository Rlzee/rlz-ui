import type { rlzConfig } from "./types";
import { rlzConfigSchema } from "./schemas";
import { logger } from "../utils/logger";
import path from "path";
import fs from "fs-extra";

/**
 * Reads an optional registryVersion pin from rlz.config.json without failing
 * when the project is not initialized yet or when other fields are invalid.
 * The value is validated as SemVer when the registry release is resolved.
 */
export function readConfigRegistryVersion(cwd: string): string | undefined {
  const configPath = path.join(cwd, "rlz.config.json");
  if (!fs.pathExistsSync(configPath)) return undefined;

  try {
    const raw = fs.readJsonSync(configPath);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return undefined;
    }
    const version = (raw as Record<string, unknown>).registryVersion;
    return typeof version === "string" ? version : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Reads and validates the rlz-ui config from rlz.config.json
 * @param cwd - The current working directory.
 * @returns The validated rlz configuration object.
 */
export function readConfig(cwd: string): rlzConfig {
  const configPath = path.join(cwd, "rlz.config.json");

  if (!fs.pathExistsSync(configPath)) {
    logger.error(`rlz.config.json not found in ${cwd}`);
    process.exit(1);
  }

  try {
    const parsed = fs.readJsonSync(configPath);
    const config = rlzConfigSchema.parse(parsed);
    return config;
  } catch (error: any) {
    logger.error("Failed to read or validate rlz.config.json");
    logger.error(error);
    process.exit(1);
  }
}
