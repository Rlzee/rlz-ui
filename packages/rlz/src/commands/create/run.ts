import { getPackageManager } from "@/utils/get-package-manager";
import { execa } from "execa";

import type { Framework } from "@/types/framework";
type createOptions = {
  cwd: string;
  project: {
    name: string;
    framework: Framework;
  };
};

export async function runCreateCommand({
  cwd,
  project,
}: createOptions): Promise<void> {
  const packageManager = await getPackageManager(cwd);

  if (project.framework === "next") {
    const useManagerFlag =
      packageManager === "npm"
        ? "--use-npm"
        : packageManager === "yarn"
        ? "--use-yarn"
        : packageManager === "pnpm"
        ? "--use-pnpm"
        : packageManager === "bun"
        ? "--use-bun"
        : undefined;

    await execa(
      packageManager,
      [
        "create",
        "next-app",
        project.name,
        "--ts",
        "--eslint",
        "--app",
        "--src-dir",
        ...(useManagerFlag ? [useManagerFlag] : []),
      ],
      { stdio: "inherit", cwd }
    );
  }

  if (project.framework === "vite") {
    await execa(
      packageManager,
      ["create", "vite", project.name, "--template", "react-swc-ts"],
      { stdio: "inherit", cwd }
    );
  }

  if (project.framework === "react") {
    await execa(
      packageManager,
      ["create", "vite", project.name, "--template", "react-ts"],
      { stdio: "inherit", cwd }
    );
  }
}
