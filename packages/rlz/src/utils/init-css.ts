import path from "node:path";
import fs from "fs-extra";
import postcss from "postcss";
import { downloadFile } from "@/utils/get-ui-file";

const BASE_START = "/* rlz-ui:base:start */";
const BASE_END = "/* rlz-ui:base:end */";
const USER_START = "/* rlz-ui:user:start */";
const USER_END = "/* rlz-ui:user:end */";

export type InitCssResult = {
  backupPath?: string;
  merged: boolean;
};

export type InitCssMode = "merge" | "replace";

type InitCssOptions = {
  cwd: string;
  cssPath: string;
  cssUrl: string;
  cssSha256?: string;
  mode?: InitCssMode;
};

type Download = (
  url: string,
  destination: string,
  expectedSha256?: string
) => Promise<void>;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wrapBase(css: string): string {
  return `${BASE_START}\n${css.trim()}\n${BASE_END}`;
}

function hasManagedBase(css: string): boolean {
  return css.includes(BASE_START) && css.includes(BASE_END);
}

function looksLikeLegacyRlzCss(css: string): boolean {
  return (
    css.includes("@theme inline") &&
    css.includes("--color-background: var(--background)") &&
    css.includes(".ui-title")
  );
}

function normalizeImport(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function splitTopLevelImports(css: string): {
  imports: string[];
  rest: string;
} {
  try {
    const root = postcss.parse(css);
    const imports: string[] = [];

    for (const node of [...root.nodes]) {
      if (
        node.type === "atrule" &&
        ["import", "charset", "namespace"].includes(node.name)
      ) {
        const statement = node.toString().trim();
        imports.push(statement.endsWith(";") ? statement : `${statement};`);
        node.remove();
      }
    }

    return { imports, rest: root.toString() };
  } catch {
    // PostCSS rejects malformed sheets; fall back to moving the directives that
    // must stay before regular rules without otherwise rewriting the user's CSS.
    const imports: string[] = [];
    const rest = css.replace(
      /^[ \t]*@(?:import|charset|namespace)\b[^;]*;[ \t]*(?:\r?\n)?/gim,
      (match) => {
        imports.push(match.trim());
        return "";
      }
    );
    return { imports, rest };
  }
}

export function mergeInitCss(
  baseCss: string,
  existingCss: string
): { css: string; merged: boolean } {
  const managedBase = wrapBase(baseCss);

  if (!existingCss.trim()) {
    return { css: `${managedBase}\n`, merged: false };
  }

  if (hasManagedBase(existingCss)) {
    const baseBlock = new RegExp(
      `${escapeRegExp(BASE_START)}[\\s\\S]*?${escapeRegExp(BASE_END)}`
    );
    const css = existingCss.replace(baseBlock, () => managedBase);

    return {
      css: css.endsWith("\n") ? css : `${css}\n`,
      merged: css.includes(USER_START) && css.includes(USER_END),
    };
  }

  if (
    existingCss.trim() === baseCss.trim() ||
    looksLikeLegacyRlzCss(existingCss)
  ) {
    return { css: `${managedBase}\n`, merged: false };
  }

  const baseImports = new Set(
    splitTopLevelImports(baseCss).imports.map(normalizeImport)
  );
  const { imports, rest } = splitTopLevelImports(existingCss);
  const userImports = imports.filter(
    (value) => !baseImports.has(normalizeImport(value))
  );
  const userCss = rest.trim();

  if (!userCss) {
    return {
      css: `${[
        ...(userImports.length ? [userImports.join("\n")] : []),
        managedBase,
      ].join("\n\n")}\n`,
      merged: false,
    };
  }

  const sections = [
    ...(userImports.length ? [userImports.join("\n")] : []),
    managedBase,
    `${USER_START}\n${userCss}\n${USER_END}`,
  ];

  return { css: `${sections.join("\n\n")}\n`, merged: true };
}

async function writeBackup(filePath: string, contents: string): Promise<string> {
  const base = `${filePath}.bak`;

  for (let index = 0; ; index++) {
    const candidate = index === 0 ? base : `${base}.${index}`;
    try {
      await fs.writeFile(candidate, contents, { encoding: "utf8", flag: "wx" });
      return candidate;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
        throw error;
      }
    }
  }
}

export async function installInitCss(
  { cwd, cssPath, cssUrl, cssSha256, mode = "merge" }: InitCssOptions,
  download: Download = (url, destination, expectedSha256) =>
    downloadFile(url, destination, { expectedSha256 })
): Promise<InitCssResult> {
  const targetPath = path.resolve(cwd, cssPath);
  await fs.ensureDir(path.dirname(targetPath));

  const targetStat = await fs.stat(targetPath).catch((error) => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });

  if (targetStat && !targetStat.isFile()) {
    throw new Error(
      `Cannot write CSS to "${cssPath}": it is not a regular file.`
    );
  }

  const existingCss = targetStat
    ? await fs.readFile(targetPath, "utf8")
    : "";

  // Stage the download next to the target so a failed request never truncates
  // the user's stylesheet, and the final replacement stays on one filesystem.
  const staging = await fs.mkdtemp(
    path.join(path.dirname(targetPath), ".rlz-")
  );

  try {
    const stagedPath = path.join(staging, path.basename(targetPath));
    await download(cssUrl, stagedPath, cssSha256);
    const downloadedCss = await fs.readFile(stagedPath, "utf8");
    const { css, merged } =
      mode === "replace"
        ? mergeInitCss(downloadedCss, "")
        : mergeInitCss(downloadedCss, existingCss);

    if (css === existingCss) {
      return { merged };
    }

    const backupPath = existingCss.trim()
      ? await writeBackup(targetPath, existingCss)
      : undefined;

    await fs.writeFile(stagedPath, css, "utf8");
    await fs.rename(stagedPath, targetPath);

    return { backupPath, merged };
  } finally {
    await fs.remove(staging);
  }
}
