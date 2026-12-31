import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  LIFECYCLE_CONFIG_FILE,
  parseLifecycleOverlay,
  serializeLifecycleOverlay,
} from "../packages/registry/src/release-builder";

type Mode = "prepare" | "sync";

type CliArgs = {
  mode: Mode;
  repoRoot: string;
  repo?: string;
  output: string;
  maxAttempts: number;
};

export type CommandRunner = (
  command: string,
  args: string[],
  cwd: string
) => string;

function runCommand(command: string, args: string[], cwd: string): string {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch (error) {
    const failure = error as {
      stderr?: string | Buffer;
      stdout?: string | Buffer;
      message?: string;
    };
    const stderr = failure.stderr ? String(failure.stderr).trim() : "";
    const stdout = failure.stdout ? String(failure.stdout).trim() : "";
    const detail = stderr || stdout || failure.message || String(error);
    throw new Error(`Command failed: ${command} ${args.join(" ")}: ${detail}`);
  }
}

function parseArgs(argv: string[]): CliArgs {
  const [rawMode, ...rest] = argv;
  if (rawMode !== "prepare" && rawMode !== "sync") {
    throw new Error("Expected mode 'prepare' or 'sync' as the first argument.");
  }

  const values = new Map<string, string>();
  for (let index = 0; index < rest.length; index++) {
    const arg = rest[index];
    if (!arg || !arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const value = rest[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }
    values.set(key, value);
    index++;
  }

  const repoRoot = path.resolve(values.get("repo-root") ?? process.cwd());
  const outputValue = values.get("output");
  if (!outputValue) {
    throw new Error("Missing required option --output");
  }
  const maxAttempts = Number(values.get("max-attempts") ?? "8");
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new Error("--max-attempts must be a positive integer");
  }

  return {
    mode: rawMode,
    repoRoot,
    repo: values.get("repo"),
    output: path.resolve(repoRoot, outputValue),
    maxAttempts,
  };
}

function fetchMainSha(repoRoot: string, run: CommandRunner): string {
  run(
    "git",
    [
      "-C",
      repoRoot,
      "fetch",
      "--no-tags",
      "origin",
      "+refs/heads/main:refs/remotes/origin/main",
    ],
    repoRoot
  );
  return run(
    "git",
    ["-C", repoRoot, "rev-parse", "refs/remotes/origin/main"],
    repoRoot
  ).trim();
}

function readMainLifecycleConfig(
  repoRoot: string,
  mainSha: string,
  run: CommandRunner
): string {
  try {
    return run(
      "git",
      ["-C", repoRoot, "show", `${mainSha}:${LIFECYCLE_CONFIG_FILE}`],
      repoRoot
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Unable to read ${LIFECYCLE_CONFIG_FILE} from main (${mainSha}): ${message}`
    );
  }
}

function isNoPublishedReleaseError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message.trim() : String(error).trim();
  return (
    message === "release not found" || message.endsWith(": release not found")
  );
}

function resolveLatestReleaseTag(
  repoRoot: string,
  repo: string | undefined,
  run: CommandRunner
): string | undefined {
  let tag: string;
  try {
    tag = run(
      "gh",
      [
        "release",
        "view",
        ...(repo ? ["--repo", repo] : []),
        "--json",
        "tagName",
        "--jq",
        ".tagName",
      ],
      repoRoot
    ).trim();
  } catch (error) {
    if (isNoPublishedReleaseError(error)) {
      return undefined;
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Unable to resolve the actual latest published GitHub Release: ${message}`
    );
  }

  if (!tag) {
    throw new Error(
      "Unable to resolve the actual latest published GitHub Release: gh returned an empty tag name."
    );
  }

  return tag;
}

function uploadLifecycleAsset(
  repoRoot: string,
  repo: string | undefined,
  tag: string,
  outputPath: string,
  run: CommandRunner
): void {
  try {
    run(
      "gh",
      [
        "release",
        "upload",
        tag,
        outputPath,
        "--clobber",
        ...(repo ? ["--repo", repo] : []),
      ],
      repoRoot
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Failed to upload lifecycle.json to release ${tag}: ${message}`
    );
  }
}

function writeOverlay(outputPath: string, json: string): void {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, json, "utf8");
}

function readValidatedOverlay(
  repoRoot: string,
  mainSha: string,
  run: CommandRunner
) {
  const raw = readMainLifecycleConfig(repoRoot, mainSha, run);
  return parseLifecycleOverlay(
    raw,
    `${LIFECYCLE_CONFIG_FILE} from main (${mainSha.slice(0, 7)})`
  );
}

export function prepareLifecycleOverlay({
  repoRoot = process.cwd(),
  output,
  run = runCommand,
  log = console.log,
}: {
  repoRoot?: string;
  output: string;
  run?: CommandRunner;
  log?: (message: string) => void;
}): { mainSha: string; output: string } {
  const mainSha = fetchMainSha(repoRoot, run);
  const overlay = readValidatedOverlay(repoRoot, mainSha, run);
  const resolvedOutput = path.resolve(repoRoot, output);
  writeOverlay(resolvedOutput, serializeLifecycleOverlay(overlay));
  log(
    `Prepared lifecycle.json from main@${mainSha.slice(
      0,
      7
    )} at ${resolvedOutput}`
  );
  return { mainSha, output: resolvedOutput };
}

export type SyncLifecycleResult = {
  skipped: boolean;
  mainSha: string | null;
  tag: string | null;
  output: string | null;
};

export function syncLifecycleOverlay({
  repoRoot = process.cwd(),
  repo,
  output,
  maxAttempts = 8,
  run = runCommand,
  log = console.log,
}: {
  repoRoot?: string;
  repo?: string;
  output: string;
  maxAttempts?: number;
  run?: CommandRunner;
  log?: (message: string) => void;
}): SyncLifecycleResult {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new Error("maxAttempts must be a positive integer");
  }

  const resolvedOutput = path.resolve(repoRoot, output);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const latestTag = resolveLatestReleaseTag(repoRoot, repo, run);
    if (!latestTag) {
      if (attempt > 1) {
        throw new Error(
          "No published GitHub Release exists for lifecycle metadata."
        );
      }
      log(
        "No published registry release found. Lifecycle synchronization skipped."
      );
      return {
        skipped: true,
        mainSha: null,
        tag: null,
        output: null,
      };
    }

    const mainSha = fetchMainSha(repoRoot, run);
    const overlay = readValidatedOverlay(repoRoot, mainSha, run);
    writeOverlay(resolvedOutput, serializeLifecycleOverlay(overlay));

    const mainBeforeUpload = fetchMainSha(repoRoot, run);
    if (mainBeforeUpload !== mainSha) {
      log(
        `Main advanced while preparing lifecycle.json (${mainSha.slice(
          0,
          7
        )} -> ${mainBeforeUpload.slice(
          0,
          7
        )}); retrying (attempt ${attempt}/${maxAttempts}).`
      );
      continue;
    }

    const mainAtUpload = fetchMainSha(repoRoot, run);
    if (mainAtUpload !== mainSha) {
      log(
        `Main advanced before uploading lifecycle.json (${mainSha.slice(
          0,
          7
        )} -> ${mainAtUpload.slice(
          0,
          7
        )}); retrying (attempt ${attempt}/${maxAttempts}).`
      );
      continue;
    }

    uploadLifecycleAsset(repoRoot, repo, latestTag, resolvedOutput, run);

    const mainAfterUpload = fetchMainSha(repoRoot, run);
    const latestTagAfterUpload = resolveLatestReleaseTag(repoRoot, repo, run);
    if (!latestTagAfterUpload) {
      throw new Error(
        "No published GitHub Release exists after uploading lifecycle.json."
      );
    }

    if (mainAfterUpload === mainSha && latestTagAfterUpload === latestTag) {
      log(
        `Synchronized lifecycle.json to release ${latestTag} from main@${mainSha.slice(
          0,
          7
        )}.`
      );
      return {
        skipped: false,
        mainSha,
        tag: latestTag,
        output: resolvedOutput,
      };
    }

    log(
      `Lifecycle source or latest release changed during upload (main ${mainSha.slice(
        0,
        7
      )} -> ${mainAfterUpload.slice(
        0,
        7
      )}, release ${latestTag} -> ${latestTagAfterUpload}); retrying (attempt ${attempt}/${maxAttempts}).`
    );
  }

  throw new Error(
    `Failed to synchronize lifecycle.json after ${maxAttempts} attempts because main or the latest release kept changing.`
  );
}

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.mode === "prepare") {
    prepareLifecycleOverlay({
      repoRoot: args.repoRoot,
      output: args.output,
    });
    return;
  }

  syncLifecycleOverlay({
    repoRoot: args.repoRoot,
    repo: args.repo,
    output: args.output,
    maxAttempts: args.maxAttempts,
  });
}

const invoked =
  typeof process !== "undefined" &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (invoked) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
