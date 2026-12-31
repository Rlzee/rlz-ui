import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  generateReleaseBundle,
  writeReleaseBundle,
} from "../packages/registry/src/release-builder";

type CliArgs = {
  version: string;
  tag: string;
  commit: string;
  minCliVersion: string;
  outputDir: string;
  repoRoot: string;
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

  const required = ["version", "commit", "min-cli-version", "output"];
  for (const key of required) {
    if (!values.get(key)) throw new Error(`Missing required option --${key}`);
  }

  const version = values.get("version")!;
  return {
    version,
    tag: values.get("tag") ?? `v${version}`,
    commit: values.get("commit")!,
    minCliVersion: values.get("min-cli-version")!,
    outputDir: path.resolve(values.get("output")!),
    repoRoot: path.resolve(values.get("repo-root") ?? process.cwd()),
  };
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const bundle = await generateReleaseBundle({
    repoRoot: args.repoRoot,
    version: args.version,
    tag: args.tag,
    commit: args.commit,
    minCliVersion: args.minCliVersion,
  });
  await writeReleaseBundle(bundle, args.outputDir);
  console.log(
    `Release ${bundle.latest.tag} (${bundle.latest.commit}) written to ${args.outputDir}: ${bundle.assets.length} files.`
  );
}

const invoked =
  typeof process !== "undefined" &&
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (invoked) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
