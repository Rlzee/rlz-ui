import fs from "fs-extra";
import path from "path";

import { Project } from "ts-morph";
import { downloadFile } from "@/utils/get-ui-file";
import { UpdateComponent } from "@/utils/update-component";
import { installDependencies } from "@/utils/install-dependencies";

import type { rlzConfig } from "@/config/types";
import type { RegistryRelease } from "@/registry/client";
import type {
  Registry,
  RegistryItem,
  RegistryPreset,
  RegistryReleaseManifest,
} from "@rlzee/registry";

type InstallItemOptions = {
  item: RegistryItem;
  registry: Registry | RegistryReleaseManifest;
  dirs: Record<string, string>;
  config: rlzConfig;
  cwd: string;
  preset?: RegistryPreset;
  release?: RegistryRelease;
  confirmOverwrite?: (filePath: string) => Promise<boolean>;
};

type Download = (
  url: string,
  destination: string,
  expectedSha256?: string
) => Promise<void>;

const typeToDir = {
  component: "components",
  hook: "hooks",
  lib: "lib",
} as const;

function getItemPath(item: RegistryItem, dirs: Record<string, string>) {
  const baseDir = dirs[typeToDir[item.type]];
  if (!baseDir) {
    throw new Error(`Target directory not found for type: ${item.type}`);
  }

  const subDir = item.type === "component" ? item.destPath ?? "ui" : "";
  if (subDir.includes("..")) {
    throw new Error(`Invalid destPath in registry for ${item.name}`);
  }
  return path.join(baseDir, subDir, path.basename(item.path));
}

export async function installItem(
  {
    item,
    registry,
    dirs,
    config,
    cwd,
    preset,
    release,
    confirmOverwrite,
  }: InstallItemOptions,
  download: Download = (url, destination, expectedSha256) =>
    downloadFile(url, destination, { expectedSha256 })
) {
  const visited = new Set<string>();
  const plan: Array<{
    item: RegistryItem;
    itemPath: string;
    overwrite: boolean;
    requested: boolean;
  }> = [];

  const resolveItemSource = (item: RegistryItem) => {
    if (!release) {
      // Legacy unit-test callers pass a mock downloader without a release.
      return { url: item.path, sha256: undefined };
    }

    const file = release.manifest.files[item.path];
    if (!file) {
      throw new Error(
        `File "${item.path}" is missing from registry release ${release.tag}.`
      );
    }

    return {
      url: `${release.baseUrl}/${file.asset}`,
      sha256: file.sha256,
    };
  };

  const prepareItem = async (item: RegistryItem, destination: string) => {
    const source = resolveItemSource(item);

    await download(source.url, destination, source.sha256);

    if (item.type === "component") {
      const project = new Project();
      const sourceFile = project.addSourceFileAtPath(destination);
      await UpdateComponent({
        sourceFile,
        config,
        componentId: item.id,
        icons: item.icons,
        iconOverrides: preset?.recommendations?.icons?.overrides?.[item.id],
        customization: preset?.components?.[item.id],
        componentEdits: preset?.components,
      });
    }

    if (item.dependencies?.length) {
      await installDependencies(item.dependencies, cwd, true);
    }
  };

  // Plan every file and resolve overwrite confirmation before touching disk.
  const planItem = async (itemId: string, requested: boolean) => {
    if (visited.has(itemId)) return;
    visited.add(itemId);

    const registryItem = registry.items[itemId];
    if (!registryItem) {
      throw new Error(`Registry item not found: ${itemId}`);
    }

    const itemPath = getItemPath(registryItem, dirs);
    const exists = await fs.pathExists(itemPath);
    const overwrite =
      exists &&
      requested &&
      registryItem.type === "component" &&
      Boolean(await confirmOverwrite?.(itemPath));

    if (requested && exists && !overwrite) return;
    if (overwrite && !(await fs.lstat(itemPath)).isFile()) {
      throw new Error(
        `Cannot overwrite "${itemPath}": it is not a regular file.`
      );
    }

    if (
      registryItem.type === "component" &&
      registryItem.registryDependencies?.length
    ) {
      for (const dependency of registryItem.registryDependencies) {
        await planItem(dependency, false);
      }
    }

    if (exists && !overwrite) return;
    if (!overwrite && (await fs.pathExists(itemPath))) return;

    plan.push({ item: registryItem, itemPath, overwrite, requested });
  };

  await planItem(item.id, true);

  const staged: Array<{ staging: string; replacement: string; itemPath: string }> =
    [];

  try {
    // Prepare every file in staging first. A failed download, checksum,
    // transformation or dependency install leaves every destination untouched.
    for (const entry of plan) {
      await fs.ensureDir(path.dirname(entry.itemPath));
      const staging = await fs.mkdtemp(
        path.join(path.dirname(entry.itemPath), ".rlz-")
      );
      const replacement = path.join(staging, path.basename(entry.itemPath));
      staged.push({ staging, replacement, itemPath: entry.itemPath });
      await prepareItem(entry.item, replacement);
    }

    // Commit only after all files were prepared successfully.
    for (const entry of staged) {
      await fs.rename(entry.replacement, entry.itemPath);
    }
  } finally {
    await Promise.all(staged.map((entry) => fs.remove(entry.staging)));
  }

  const root = plan.find((entry) => entry.requested);
  if (!root) return "skipped";
  return root.overwrite ? "overwritten" : "added";
}
