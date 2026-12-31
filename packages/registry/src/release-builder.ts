import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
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
  assets: ReleaseAsset[];
  checksums: string;
  manifestJson: string;
  latestJson: string;
};

export type BuildReleaseOptions = {
  repoRoot: string;
  version: string;
  tag?: string;
  commit: string;
  minCliVersion: string;
};

export function sha256Hex(contents: Buffer | string): string {
  return createHash("sha256").update(contents).digest("hex");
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

  const manifest = RegistryReleaseManifestSchema.parse({
    schemaVersion: REGISTRY_MANIFEST_SCHEMA_VERSION,
    version,
    minCliVersion,
    release: { tag, commit },
    styles: { ...RELEASE_STYLE_PATHS },
    items: devRegistry.items,
    presets: devRegistry.presets,
    files,
  });

  const latest = RegistryLatestSchema.parse({ version, tag, commit });
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  const latestJson = `${JSON.stringify(latest, null, 2)}\n`;

  const checksumEntries: Array<[string, string]> = [
    ["registry.json", sha256Hex(manifestJson)],
    ...assets.map((entry): [string, string] => [entry.asset, entry.sha256]),
  ];
  checksumEntries.sort(([a], [b]) => a.localeCompare(b));
  const checksums = `${checksumEntries
    .map(([name, digest]) => `${digest}  ${name}`)
    .join("\n")}\n`;

  return { manifest, latest, assets, checksums, manifestJson, latestJson };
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
    path.join(outputDir, "checksums.sha256"),
    bundle.checksums,
    "utf8"
  );
}
