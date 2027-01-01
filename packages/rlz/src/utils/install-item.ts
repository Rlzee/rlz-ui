import fs from "fs-extra";
import path from "path";
import { rmdir } from "node:fs/promises";

import { Project } from "ts-morph";
import { UI_URL } from "@/config";
import { getUiFile } from "@/utils/get-ui-file";
import { UpdateComponent } from "@/utils/update-component";
import {
  installDependencies,
  validateDependencyNames,
} from "@/utils/install-dependencies";

import type { rlzConfig } from "@/config/types";
import type { Registry, RegistryItem, RegistryPreset } from "@rlzee/registry";

type InstallItemOptions = {
  item: RegistryItem;
  registry: Registry;
  dirs: Record<string, string>;
  config: rlzConfig;
  cwd: string;
  preset?: RegistryPreset;
  /** Additional dependencies to install after file preparation (for example an icon library). */
  extraDependencies?: string[];
  confirmOverwrite?: (filePath: string) => Promise<boolean>;
};

type Download = (url: string, destination: string) => Promise<void>;

/**
 * Internal seams used by tests to simulate project/fs failures. Production
 * callers should omit this argument.
 */
export type InstallItemOperations = {
  rename?: (oldPath: string, newPath: string) => Promise<void>;
  remove?: (targetPath: string) => Promise<void>;
  installDependencies?: (
    deps: string[],
    cwd: string,
    silent?: boolean
  ) => Promise<void>;
};

type StagedEntry = {
  staging: string;
  replacement: string;
  itemPath: string;
};

type CommitRecord = StagedEntry & {
  backupPath: string;
  hadOriginal: boolean;
  installed: boolean;
};

const DEPENDENCY_MANIFEST_FILES = [
  "package.json",
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "deno.lock",
];

const typeToDir = {
  component: "components",
  hook: "hooks",
  lib: "lib",
} as const;

const SAFE_DEST_SEGMENT = /^[A-Za-z0-9._-]+$/;
const WINDOWS_DRIVE = /^[A-Za-z]:/;
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

function getDestPathError(relativePath: unknown): string | null {
  if (typeof relativePath !== "string" || relativePath.length === 0) {
    return "path must be a non-empty string";
  }

  if (relativePath.length > 1024) {
    return "path is too long";
  }

  if (relativePath.includes("\\")) {
    return "Windows path separators are not allowed";
  }

  if (relativePath.includes("\0")) {
    return "NUL characters are not allowed";
  }

  if (relativePath.startsWith("/")) {
    return "absolute paths are not allowed";
  }

  if (WINDOWS_DRIVE.test(relativePath)) {
    return "Windows drive paths are not allowed";
  }

  if (relativePath.includes("%")) {
    return "percent-encoded or ambiguous characters are not allowed";
  }

  for (const segment of relativePath.split("/")) {
    if (segment === "") {
      return "empty path segments are not allowed";
    }

    if (segment === "." || segment === "..") {
      return "relative traversal segments are not allowed";
    }

    if (segment.endsWith(".")) {
      return "segments ending with a dot are not allowed";
    }

    if (!SAFE_DEST_SEGMENT.test(segment)) {
      return `segment "${segment}" contains invalid characters`;
    }

    if (WINDOWS_RESERVED.test(segment)) {
      return `segment "${segment}" is a reserved Windows device name`;
    }
  }

  return null;
}

function assertSafeDestPath(relativePath: string, label: string) {
  const reason = getDestPathError(relativePath);
  if (reason) {
    throw new Error(
      `Invalid ${label} path in registry: "${relativePath}" (${reason})`
    );
  }
}

function getItemPath(item: RegistryItem, dirs: Record<string, string>) {
  const baseDir = dirs[typeToDir[item.type]];
  if (!baseDir) {
    throw new Error(`Target directory not found for type: ${item.type}`);
  }

  if (item.type === "component") {
    const subDir = item.destPath ?? "ui";
    assertSafeDestPath(subDir, `destination for item "${item.name}"`);
    return path.join(baseDir, subDir, path.basename(item.path));
  }

  return path.join(baseDir, path.basename(item.path));
}

async function ensureDirTracked(dir: string, createdDirs: string[]) {
  const missing: string[] = [];
  let current = dir;
  while (!(await fs.pathExists(current))) {
    missing.push(current);
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }

  await fs.ensureDir(dir);

  for (const created of missing.reverse()) {
    createdDirs.push(created);
  }
}

async function snapshotDependencyManifests(
  cwd: string
): Promise<Map<string, Buffer | null>> {
  const snapshot = new Map<string, Buffer | null>();
  for (const name of DEPENDENCY_MANIFEST_FILES) {
    const filePath = path.join(cwd, name);
    snapshot.set(
      filePath,
      (await fs.pathExists(filePath)) ? await fs.readFile(filePath) : null
    );
  }
  return snapshot;
}

async function restoreDependencyManifests(
  snapshot: Map<string, Buffer | null>
): Promise<string[]> {
  const errors: string[] = [];
  for (const [filePath, contents] of snapshot) {
    try {
      if (contents === null) {
        await fs.remove(filePath);
      } else {
        await fs.writeFile(filePath, contents);
      }
    } catch (error) {
      errors.push(
        `${filePath}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  return errors;
}

async function installDependenciesWithManifestRollback(
  deps: string[],
  cwd: string,
  installer: NonNullable<InstallItemOperations["installDependencies"]>
): Promise<void> {
  if (deps.length === 0) return;

  const snapshot = await snapshotDependencyManifests(cwd);
  try {
    await installer(deps, cwd, true);
  } catch (error) {
    const restoreErrors = await restoreDependencyManifests(snapshot);
    const message = error instanceof Error ? error.message : String(error);
    if (restoreErrors.length > 0) {
      throw new Error(
        `Dependency installation failed (${message}) and some dependency manifest files could not be restored: ${restoreErrors.join("; ")}. No component files were installed.`,
        { cause: error }
      );
    }
    throw new Error(
      `Dependency installation failed (${message}). Project dependency manifests were restored; no component files were installed.`,
      { cause: error }
    );
  }
}

/**
 * Replaces staged files one by one. Individual renames are atomic on the same
 * filesystem, but a series of renames is not a single atomic transaction.
 * Existing files are moved into their staging directory first so a failed
 * rename can restore every previous file and remove files created during this
 * commit. If a rollback itself fails, the staging directory holding the backup
 * is preserved and its path is reported to the caller.
 */
async function commitStagedEntries(
  staged: StagedEntry[],
  rename: (oldPath: string, newPath: string) => Promise<void>,
  remove: (targetPath: string) => Promise<void>,
  preserveStaging: Set<string>
): Promise<void> {
  const records: CommitRecord[] = [];

  try {
    for (const entry of staged) {
      const record: CommitRecord = {
        ...entry,
        backupPath: path.join(
          entry.staging,
          `.backup-${path.basename(entry.itemPath)}`
        ),
        hadOriginal: false,
        installed: false,
      };
      records.push(record);

      if (await fs.pathExists(entry.itemPath)) {
        await rename(entry.itemPath, record.backupPath);
        record.hadOriginal = true;
      }

      await rename(entry.replacement, entry.itemPath);
      record.installed = true;
    }
  } catch (error) {
    const rollbackErrors: string[] = [];

    for (const record of [...records].reverse()) {
      if (record.installed) {
        try {
          await remove(record.itemPath);
          record.installed = false;
        } catch (rollbackError) {
          rollbackErrors.push(
            `remove ${record.itemPath}: ${
              rollbackError instanceof Error
                ? rollbackError.message
                : String(rollbackError)
            }`
          );
        }
      }

      if (record.hadOriginal) {
        try {
          await rename(record.backupPath, record.itemPath);
          record.hadOriginal = false;
        } catch (rollbackError) {
          preserveStaging.add(record.staging);
          rollbackErrors.push(
            `restore ${record.itemPath}: ${
              rollbackError instanceof Error
                ? rollbackError.message
                : String(rollbackError)
            }`
          );
        }
      }
    }

    const originalMessage =
      error instanceof Error ? error.message : String(error);

    if (rollbackErrors.length > 0) {
      const preserved = [...preserveStaging];
      const preservedNote =
        preserved.length > 0
          ? `. Backup files were preserved in: ${preserved.join(", ")}`
          : "";
      throw new Error(
        `Component installation failed (${originalMessage}) and rollback was incomplete: ${rollbackErrors.join("; ")}${preservedNote}`,
        { cause: error }
      );
    }

    throw new Error(
      `Component installation failed and all file changes were rolled back: ${originalMessage}`,
      { cause: error }
    );
  }
}

export async function installItem(
  {
    item,
    registry,
    dirs,
    config,
    cwd,
    preset,
    extraDependencies = [],
    confirmOverwrite,
  }: InstallItemOptions,
  download: Download = getUiFile,
  operations: InstallItemOperations = {}
) {
  const rename = operations.rename ?? fs.rename;
  const remove = operations.remove ?? fs.remove;
  const dependencyInstaller =
    operations.installDependencies ?? installDependencies;

  const visited = new Set<string>();
  const plan: Array<{
    item: RegistryItem;
    itemPath: string;
    overwrite: boolean;
    requested: boolean;
  }> = [];

  const prepareItem = async (item: RegistryItem, destination: string) => {
    const itemUrl = `${UI_URL}/${item.path}`;

    await download(itemUrl, destination);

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

  const dependencies = [
    ...new Set([
      ...plan.flatMap((entry) => entry.item.dependencies ?? []),
      ...extraDependencies,
    ]),
  ];
  // Validate package names before any download or project modification.
  validateDependencyNames(dependencies);

  const staged: StagedEntry[] = [];
  const preserveStaging = new Set<string>();
  const createdDirs: string[] = [];

  try {
    // Prepare every file in staging first. A failed download or transformation
    // leaves every destination untouched.
    for (const entry of plan) {
      await ensureDirTracked(path.dirname(entry.itemPath), createdDirs);
      const staging = await fs.mkdtemp(
        path.join(path.dirname(entry.itemPath), ".rlz-")
      );
      const replacement = path.join(staging, path.basename(entry.itemPath));
      staged.push({ staging, replacement, itemPath: entry.itemPath });
      await prepareItem(entry.item, replacement);
    }

    // Dependency installation is additive and happens only after all files
    // were downloaded and transformed successfully, but before any source file
    // is committed. If npm fails, package manifests are restored and no
    // component files are written; node_modules itself is managed by the
    // package manager and is not rolled back. If a later file commit fails,
    // component files are rolled back but successfully installed packages
    // remain, because dependency installation is not reversed.
    await installDependenciesWithManifestRollback(
      dependencies,
      cwd,
      dependencyInstaller
    );

    // Commit all files with backup + rollback support.
    await commitStagedEntries(staged, rename, remove, preserveStaging);
  } finally {
    await Promise.all(
      staged
        .filter((entry) => !preserveStaging.has(entry.staging))
        .map((entry) => fs.remove(entry.staging).catch(() => undefined))
    );
    for (const dir of [...createdDirs].reverse()) {
      await rmdir(dir).catch(() => undefined);
    }
  }

  const root = plan.find((entry) => entry.requested);
  if (!root) return "skipped";
  return root.overwrite ? "overwritten" : "added";
}
