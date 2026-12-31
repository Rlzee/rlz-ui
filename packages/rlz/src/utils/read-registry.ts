import { readConfigRegistryVersion } from "@/config/read";
import {
  resolveRegistryRelease,
  selectRegistryVersion,
  type ResolveRegistryReleaseOptions,
} from "@/registry/client";

export type ReadRegistryOptions = ResolveRegistryReleaseOptions & {
  /** Project directory used to read `rlz.config.json`. */
  cwd?: string;
  /** Pre-read configuration value; skips reading rlz.config.json when set. */
  configVersion?: string;
  /** Injectable environment for tests. */
  env?: Record<string, string | undefined>;
};

export function readRegistry(options: ReadRegistryOptions = {}) {
  const {
    cwd = process.cwd(),
    configVersion,
    env = process.env,
    ...releaseOptions
  } = options;

  const version = selectRegistryVersion({
    explicitVersion: options.version,
    configVersion:
      configVersion !== undefined
        ? configVersion
        : readConfigRegistryVersion(cwd),
    envVersion: env.RLZ_REGISTRY_VERSION,
  });

  return resolveRegistryRelease({ ...releaseOptions, version });
}
