import {
  REGISTRY_MANIFEST_SCHEMA_VERSION,
  RegistryLatestSchema,
  RegistryReleaseManifestSchema,
  assertSafeReleasePath,
  type RegistryLatest,
  type RegistryReleaseManifest,
} from "@rlzee/registry";
import { REGISTRY_LATEST_URL, REGISTRY_RELEASE_BASE_URL } from "@/config";
import { CLI_VERSION } from "@/version";
import { compareSemver, normalizeRegistryVersion } from "./semver";
import { fetchJson, type FetchLike } from "./http";

export type RegistryRelease = {
  manifest: RegistryReleaseManifest;
  version: string;
  tag: string;
  commit: string;
  baseUrl: string;
};

export type RegistryVersionResolutionOptions = {
  explicitVersion?: string;
  configVersion?: string;
  envVersion?: string;
};

/**
 * Single precedence rule for every command:
 * explicit CLI override > RLZ_REGISTRY_VERSION > project config > latest.
 */
export function selectRegistryVersion({
  explicitVersion,
  configVersion,
  envVersion,
}: RegistryVersionResolutionOptions): string | undefined {
  return (
    explicitVersion?.trim() ||
    envVersion?.trim() ||
    configVersion?.trim() ||
    undefined
  );
}

export type ResolveRegistryReleaseOptions = {
  /** Pin a specific release (with or without a leading "v"). Omit for latest. */
  version?: string;
  latestUrl?: string;
  releaseBaseUrl?: string;
  cliVersion?: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  /** Internal/test hook used to simulate older CLI schema support. */
  supportedSchemaVersion?: number;
};

export function assertSchemaVersionCompatible(
  actualSchemaVersion: unknown,
  supportedSchemaVersion: number,
  manifestUrl: string,
  cliVersion = CLI_VERSION
): void {
  if (
    typeof actualSchemaVersion !== "number" ||
    !Number.isInteger(actualSchemaVersion)
  ) {
    throw new Error(
      `Invalid registry manifest at ${manifestUrl}: missing numeric schemaVersion.`
    );
  }

  if (actualSchemaVersion !== supportedSchemaVersion) {
    const detail =
      actualSchemaVersion > supportedSchemaVersion
        ? `newer than this CLI (v${cliVersion}) supports (supports schemaVersion ${supportedSchemaVersion}). Update rlz-ui with \`npx rlz-ui@latest\` before installing.`
        : `not supported by this CLI (v${cliVersion}, supports schemaVersion ${supportedSchemaVersion}). Choose a compatible registry release or update rlz-ui with \`npx rlz-ui@latest\`.`;

    throw new Error(
      `Registry manifest at ${manifestUrl} uses schemaVersion ${actualSchemaVersion}, which is ${detail}`
    );
  }
}

export function assertCliCompatibility(
  manifest: RegistryReleaseManifest,
  cliVersion = CLI_VERSION
): void {
  if (compareSemver(cliVersion, manifest.minCliVersion) < 0) {
    throw new Error(
      `Registry release ${manifest.release.tag} requires rlz-ui >= ${manifest.minCliVersion}, but the current CLI is v${cliVersion}. Update rlz-ui before installing (for example: \`npx rlz-ui@latest\`).`
    );
  }
}

export function validateManifestReferences(
  manifest: RegistryReleaseManifest
): void {
  const assetOwners = new Map<string, string>();

  for (const [relativePath, file] of Object.entries(manifest.files)) {
    assertSafeReleasePath(relativePath, "file");
    const previous = assetOwners.get(file.asset);
    if (previous) {
      throw new Error(
        `Invalid registry manifest: files "${previous}" and "${relativePath}" share release asset "${file.asset}".`
      );
    }
    assetOwners.set(file.asset, relativePath);
  }

  for (const item of Object.values(manifest.items)) {
    assertSafeReleasePath(item.path, `item "${item.id}"`);
    if (item.type === "component" && item.destPath !== undefined) {
      assertSafeReleasePath(item.destPath, `item "${item.id}" destination`);
    }
    if (!manifest.files[item.path]) {
      throw new Error(
        `Registry release ${manifest.release.tag} is missing the file entry for item "${item.id}" (${item.path}).`
      );
    }
  }

  for (const preset of Object.values(manifest.presets)) {
    assertSafeReleasePath(preset.path, `preset "${preset.id}"`);
  }

  for (const [name, stylePath] of Object.entries(manifest.styles)) {
    assertSafeReleasePath(stylePath, `style "${name}"`);
    if (!manifest.files[stylePath]) {
      throw new Error(
        `Registry release ${manifest.release.tag} is missing the ${name} stylesheet (${stylePath}).`
      );
    }
  }
}

export function parseReleaseManifest(
  raw: unknown,
  {
    manifestUrl,
    expectedVersion,
    expectedTag,
    expectedCommit,
    cliVersion = CLI_VERSION,
    supportedSchemaVersion = REGISTRY_MANIFEST_SCHEMA_VERSION,
  }: {
    manifestUrl: string;
    expectedVersion: string;
    expectedTag: string;
    expectedCommit?: string;
    cliVersion?: string;
    supportedSchemaVersion?: number;
  }
): RegistryReleaseManifest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(
      `Invalid registry manifest at ${manifestUrl}: expected a JSON object.`
    );
  }

  assertSchemaVersionCompatible(
    (raw as Record<string, unknown>).schemaVersion,
    supportedSchemaVersion,
    manifestUrl,
    cliVersion
  );

  const parsed = RegistryReleaseManifestSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid registry manifest at ${manifestUrl}: ${issues}`);
  }

  const manifest = parsed.data;

  if (manifest.version !== expectedVersion) {
    throw new Error(
      `Registry version mismatch at ${manifestUrl}: expected ${expectedVersion}, received ${manifest.version}.`
    );
  }

  if (manifest.release.tag !== expectedTag) {
    throw new Error(
      `Registry tag mismatch at ${manifestUrl}: expected ${expectedTag}, received ${manifest.release.tag}.`
    );
  }

  if (expectedCommit && manifest.release.commit !== expectedCommit) {
    throw new Error(
      `Registry commit mismatch at ${manifestUrl}: expected ${expectedCommit}, received ${manifest.release.commit}.`
    );
  }

  validateManifestReferences(manifest);
  assertCliCompatibility(manifest, cliVersion);

  return manifest;
}

function parseLatestPointer(raw: unknown, latestUrl: string): RegistryLatest {
  const parsed = RegistryLatestSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid latest registry pointer at ${latestUrl}: ${issues}`);
  }
  return parsed.data;
}

export async function resolveRegistryRelease(
  options: ResolveRegistryReleaseOptions = {}
): Promise<RegistryRelease> {
  const latestUrl = options.latestUrl ?? REGISTRY_LATEST_URL;
  const releaseBaseUrl = (
    options.releaseBaseUrl ?? REGISTRY_RELEASE_BASE_URL
  ).replace(/\/+$/, "");
  const cliVersion = options.cliVersion ?? CLI_VERSION;
  const supportedSchemaVersion =
    options.supportedSchemaVersion ?? REGISTRY_MANIFEST_SCHEMA_VERSION;
  const requestOptions = {
    fetchImpl: options.fetchImpl,
    timeoutMs: options.timeoutMs,
  };

  let latest: RegistryLatest | undefined;
  let version: string;

  const requested = options.version?.trim();
  if (requested) {
    version = normalizeRegistryVersion(requested);
  } else {
    const rawLatest = await fetchJson(latestUrl, requestOptions);
    latest = parseLatestPointer(rawLatest, latestUrl);
    version = latest.version;
  }

  const tag = `v${version}`;
  const manifestUrl = `${releaseBaseUrl}/${tag}/registry.json`;
  const rawManifest = await fetchJson(manifestUrl, requestOptions);
  const manifest = parseReleaseManifest(rawManifest, {
    manifestUrl,
    expectedVersion: version,
    expectedTag: tag,
    expectedCommit: latest?.commit,
    cliVersion,
    supportedSchemaVersion,
  });

  return {
    manifest,
    version,
    tag,
    commit: manifest.release.commit,
    baseUrl: `${releaseBaseUrl}/${tag}`,
  };
}

export function getReleaseFile(release: RegistryRelease, relativePath: string) {
  const file = release.manifest.files[relativePath];
  if (!file) {
    throw new Error(
      `File "${relativePath}" is missing from registry release ${release.tag}.`
    );
  }

  return {
    asset: file.asset,
    sha256: file.sha256,
    url: `${release.baseUrl}/${file.asset}`,
  };
}
