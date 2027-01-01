import { execa } from "execa";
import { getPackageInfo } from "./get-package-info";
import { getPackageManager } from "./get-package-manager";
import { isZodError, formatZodError } from "./validation";
import { logger } from "./logger";
import { z } from "zod";

// Zod schema to validate npm package names

const npmPackageNameSchema = z
  .string()
  .regex(
    /^(@[a-zA-Z0-9-~][a-zA-Z0-9-._~]*\/)?[a-zA-Z0-9-~][a-zA-Z0-9-._~]*$/,
    "Invalid npm package name"
  );

/** Validates npm package names before any project files are touched. */
export function validateDependencyNames(deps: string[]): void {
  try {
    deps.forEach((dep) => {
      let packageName: string;

      if (dep.startsWith("@")) {
        // Scoped package: @scope/package or @scope/package@version
        const parts = dep.split("@");
        if (parts.length === 2) {
          // @scope/package (no version)
          packageName = dep;
        } else {
          // @scope/package@version
          packageName = `@${parts[1]}`;
        }
      } else {
        // Regular package: package or package@version
        packageName = dep.split("@")[0];
      }

      npmPackageNameSchema.parse(packageName);
    });
  } catch (error) {
    if (isZodError(error)) {
      const message = `Invalid package name: ${formatZodError(error)}`;
      logger.error(message);
      throw new Error(message);
    }
    throw error;
  }
}

/**
 * Installs the given dependencies if they are not already installed.
 * This is additive only: existing dependencies are never removed.
 * @param deps Array of package names to install
 * @param cwd Working directory (default: process.cwd())
 * @param silent If true, suppresses console output (default: false)
 */
export async function installDependencies(
  deps: string[],
  cwd: string = process.cwd(),
  silent: boolean = false
) {
  if (!deps.length) return;

  validateDependencyNames(deps);
  const pkgInfo = await getPackageInfo(cwd);
  const installed = {
    ...pkgInfo?.dependencies,
    ...pkgInfo?.devDependencies,
  };
  const toInstall = deps.filter((dep) => !installed[dep]);
  if (toInstall.length === 0) {
    if (!silent) {
      console.log("All specified dependencies are already installed.");
    }
    return;
  }
  const pkgManager = await getPackageManager(cwd);
  const installArgs: Record<typeof pkgManager, string[]> = {
    npm: ["install", ...toInstall],
    yarn: ["add", ...toInstall],
    pnpm: ["add", ...toInstall],
    bun: ["add", ...toInstall],
    deno: ["add", ...toInstall.map((dep) => `npm:${dep}`)],
  };
  console.log(
    `Installing dependencies: ${toInstall.join(", ")} using ${pkgManager}`
  );
  await execa(pkgManager, installArgs[pkgManager], {
    stdio: "inherit",
    cwd,
  });
  console.log("Dependencies have been installed.");
}
