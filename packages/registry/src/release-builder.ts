import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  ACTIVE_REGISTRY_LIFECYCLE,
  REGISTRY_LIFECYCLE_OVERLAY_SCHEMA_VERSION,
  RegistryLifecycleOverlaySchema,
  type RegistryLifecycle,
  type RegistryLifecycleOverlay,
} from "./lifecycle";
import {
  REGISTRY_MANIFEST_SCHEMA_VERSION,
  RegistryLatestSchema,
  RegistryReleaseManifestSchema,
  type RegistryLatest,
  type RegistryReleaseManifest,
} from "./release";
import { RegistrySchema } from "./schema";
import { getReleasePathError } from "./paths";

export const RELEASE_STYLE_PATHS = {
  globals: "styles/globals.css",
  vite: "styles/globals.vite.css",
} as const;

export type ReleaseAsset = {
  asset: string;
  path: string;
  contents: Buffer;
  sha256: string;
};

export type ReleaseBundle = {
  manifest: RegistryReleaseManifest;
  latest: RegistryLatest;
  lifecycle: RegistryLifecycleOverlay;
  assets: ReleaseAsset[];
  checksums: string;
  manifestJson: string;
  latestJson: string;
  lifecycleJson: string;
};

export type BuildReleaseOptions = {
  repoRoot: string;
  version: string;
  tag?: string;
  commit: string;
  minCliVersion: string;
};

export const LIFECYCLE_CONFIG_FILE = "registry-lifecycle.json";

export function sha256Hex(contents: Buffer | string): string {
  return createHash("sha256").update(contents).digest("hex");
}

function formatZodIssues(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

function canonicalLifecycleOverlay(
  overlay: RegistryLifecycleOverlay
): RegistryLifecycleOverlay {
  const versions: Record<string, RegistryLifecycle> = {};
  for (const version of Object.keys(overlay.versions).sort((a, b) =>
    a.localeCompare(b)
  )) {
    versions[version] = overlay.versions[version]!;
  }
  return RegistryLifecycleOverlaySchema.parse({
    schemaVersion: overlay.schemaVersion,
    versions,
  });
}

export function parseLifecycleOverlay(
  raw: string,
  source = LIFECYCLE_CONFIG_FILE
): RegistryLifecycleOverlay {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid JSON in ${source}: ${message}`);
  }

  const parsed = RegistryLifecycleOverlaySchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error(`Invalid ${source}: ${formatZodIssues(parsed.error)}`);
  }

  return canonicalLifecycleOverlay(parsed.data);
}

/**
 * Loads the source-controlled lifecycle configuration from the repository
 * root. Missing configuration means every version defaults to active.
 */
export async function loadLifecycleOverlay(
  repoRoot: string
): Promise<RegistryLifecycleOverlay> {
  const configPath = path.join(repoRoot, LIFECYCLE_CONFIG_FILE);
  let raw: string;
  try {
    raw = await fs.readFile(configPath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return canonicalLifecycleOverlay({
        schemaVersion: REGISTRY_LIFECYCLE_OVERLAY_SCHEMA_VERSION,
        versions: {},
      });
    }
    throw error;
  }

  return parseLifecycleOverlay(raw);
}

export function serializeLifecycleOverlay(
  overlay: RegistryLifecycleOverlay
): string {
  return `${JSON.stringify(canonicalLifecycleOverlay(overlay), null, 2)}\n`;
}

export function releaseAssetName(relativePath: string): string {
  const hash = sha256Hex(relativePath).slice(0, 12);
  const basename = path.posix.basename(relativePath);
  return `${hash}-${basename}`;
}

function assertSafeRelativePath(relativePath: string) {
  const reason = getReleasePathError(relativePath);
  if (reason) {
    throw new Error(`Unsafe release file path "${relativePath}": ${reason}`);
  }
}

/**
 * Builds the immutable files and metadata for one registry release directly
 * from `packages/ui`. Nothing is written to disk: the returned bundle is
 * deterministic for a given commit, version and configuration.
 */
export async function generateReleaseBundle({
  repoRoot,
  version,
  tag = `v${version}`,
  commit,
  minCliVersion,
}: BuildReleaseOptions): Promise<ReleaseBundle> {
  const uiRoot = path.join(repoRoot, "packages", "ui");
  const uiSrc = path.join(uiRoot, "src");
  const registryJsonPath = path.join(uiRoot, "registry.json");

  const devRegistry = RegistrySchema.parse(
    JSON.parse(await fs.readFile(registryJsonPath, "utf8"))
  );

  const relativePaths = new Set<string>();
  for (const item of Object.values(devRegistry.items)) {
    assertSafeRelativePath(item.path);
    if (item.type === "component" && item.destPath !== undefined) {
      assertSafeRelativePath(item.destPath);
    }
    relativePaths.add(item.path);
  }
  for (const preset of Object.values(devRegistry.presets)) {
    assertSafeRelativePath(preset.path);
  }
  for (const stylePath of Object.values(RELEASE_STYLE_PATHS)) {
    assertSafeRelativePath(stylePath);
    relativePaths.add(stylePath);
  }

  const sortedPaths = [...relativePaths].sort((a, b) => a.localeCompare(b));
  const files: RegistryReleaseManifest["files"] = {};
  const assets: ReleaseAsset[] = [];

  for (const relativePath of sortedPaths) {
    const absolutePath = path.join(uiSrc, ...relativePath.split("/"));
    let contents: Buffer;
    try {
      contents = await fs.readFile(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        throw new Error(
          `Registry file missing from packages/ui/src: ${relativePath}`
        );
      }
      throw error;
    }

    const sha256 = sha256Hex(contents);
    const asset = releaseAssetName(relativePath);
    files[relativePath] = { asset, sha256 };
    assets.push({ asset, path: relativePath, contents, sha256 });
  }

  const lifecycle = await loadLifecycleOverlay(repoRoot);
  const versionLifecycle: RegistryLifecycle =
    lifecycle.versions[version] ?? ACTIVE_REGISTRY_LIFECYCLE;

  const manifest = RegistryReleaseManifestSchema.parse({
    schemaVersion: REGISTRY_MANIFEST_SCHEMA_VERSION,
    version,
    minCliVersion,
    lifecycle: versionLifecycle,
    release: { tag, commit },
    styles: { ...RELEASE_STYLE_PATHS },
    items: devRegistry.items,
    presets: devRegistry.presets,
    files,
  });

  const latest = RegistryLatestSchema.parse({ version, tag, commit });
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  const latestJson = `${JSON.stringify(latest, null, 2)}\n`;
  const lifecycleJson = serializeLifecycleOverlay(lifecycle);

  const checksumEntries: Array<[string, string]> = [
    ["registry.json", sha256Hex(manifestJson)],
    ...assets.map((entry): [string, string] => [entry.asset, entry.sha256]),
  ];
  checksumEntries.sort(([a], [b]) => a.localeCompare(b));
  const checksums = `${checksumEntries
    .map(([name, digest]) => `${digest}  ${name}`)
    .join("\n")}\n`;

  return {
    manifest,
    latest,
    lifecycle,
    assets,
    checksums,
    manifestJson,
    latestJson,
    lifecycleJson,
  };
}

/** Writes a release bundle as the flat asset directory uploaded to GitHub Releases. */
export async function writeReleaseBundle(
  bundle: ReleaseBundle,
  outputDir: string
): Promise<void> {
  await fs.mkdir(outputDir, { recursive: true });
  for (const asset of bundle.assets) {
    await fs.writeFile(path.join(outputDir, asset.asset), asset.contents);
  }
  await fs.writeFile(
    path.join(outputDir, "registry.json"),
    bundle.manifestJson,
    "utf8"
  );
  await fs.writeFile(
    path.join(outputDir, "latest.json"),
    bundle.latestJson,
    "utf8"
  );
  await fs.writeFile(
    path.join(outputDir, "lifecycle.json"),
    bundle.lifecycleJson,
    "utf8"
  );
  await fs.writeFile(
    path.join(outputDir, "checksums.sha256"),
    bundle.checksums,
    "utf8"
  );
}
