import {
  resolveRegistryRelease,
  type ResolveRegistryReleaseOptions,
} from "@/registry/client";

export function readRegistry(
  options: ResolveRegistryReleaseOptions = {}
) {
  const version =
    options.version?.trim() ||
    process.env.RLZ_REGISTRY_VERSION?.trim() ||
    undefined;

  return resolveRegistryRelease({ ...options, version });
}
