import { REGISTRY_SEMVER_PATTERN } from "@rlzee/registry";

export function normalizeRegistryVersion(input: string): string {
  const version = input.trim().replace(/^v/, "");

  if (!REGISTRY_SEMVER_PATTERN.test(version)) {
    throw new Error(
      `Invalid registry version "${input}". Expected a stable SemVer version such as 1.2.0.`
    );
  }

  return version;
}

export function compareSemver(a: string, b: string): number {
  const left = parseSemver(a);
  const right = parseSemver(b);

  for (let index = 0; index < 3; index++) {
    const difference = left[index]! - right[index]!;
    if (difference !== 0) return difference < 0 ? -1 : 1;
  }

  return 0;
}

function parseSemver(value: string): [number, number, number] {
  const normalized = value.trim().replace(/^v/, "");

  if (!REGISTRY_SEMVER_PATTERN.test(normalized)) {
    throw new Error(
      `Invalid SemVer version "${value}". Expected a version such as 1.2.0.`
    );
  }

  const [major, minor, patch] = normalized
    .split(".")
    .map((part) => Number(part)) as [number, number, number];

  return [major, minor, patch];
}
