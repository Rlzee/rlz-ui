import fs from "node:fs/promises";
import path from "node:path";
import {
  loadLifecycleOverlay,
  serializeLifecycleOverlay,
} from "../packages/registry/src/release-builder";

type CliArgs = {
  repoRoot: string;
  output?: string;
};

function parseArgs(argv: string[]): CliArgs {
  const values = new Map<string, string>();
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (!arg || arg === "--" || !arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for --${key}`);
    }
    values.set(key, value);
    index++;
  }

  return {
    repoRoot: path.resolve(values.get("repo-root") ?? process.cwd()),
    output: values.get("output")
      ? path.resolve(values.get("output")!)
      : undefined,
  };
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const overlay = await loadLifecycleOverlay(args.repoRoot);
  const json = serializeLifecycleOverlay(overlay);

  if (args.output) {
    await fs.mkdir(path.dirname(args.output), { recursive: true });
    await fs.writeFile(args.output, json, "utf8");
    console.log(`Lifecycle metadata written to ${args.output}`);
  } else {
    process.stdout.write(json);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
