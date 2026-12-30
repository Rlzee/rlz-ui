import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

/** Fixed build inputs only. Draft CSS is compiled in the preview document, never here. */
export async function GET() {
  const modules = join(process.cwd(), "node_modules");
  const inputs = {
    "@rlzee/ui/globals.css": join(modules, "@rlzee/ui/src/styles/globals.css"),
    tailwindcss: join(modules, "tailwindcss/index.css"),
    "./theme.css": join(modules, "tailwindcss/theme.css"),
    "./preflight.css": join(modules, "tailwindcss/preflight.css"),
    "./utilities.css": join(modules, "tailwindcss/utilities.css"),
    "tw-animate-css": join(modules, "tw-animate-css/dist/tw-animate.css"),
  };
  const entries = await Promise.all(
    Object.entries(inputs).map(async ([name, path]) => [
      name,
      await readFile(path, "utf8"),
    ])
  );
  const componentDirectory = join(modules, "@rlzee/ui/src/components/ui");
  const components = await Promise.all(
    (await readdir(componentDirectory))
      .filter((name) => name.endsWith(".tsx"))
      .map((name) => readFile(join(componentDirectory, name), "utf8"))
  );
  // @utility definitions emit only requested candidates, including state prefixes.
  const sources = Object.fromEntries(entries);
  const utilityNames = [
    ...sources["@rlzee/ui/globals.css"]!.matchAll(/@utility\s+([\w-]+)/g),
  ].map((match) => match[1]!);
  const candidates = components.join("\n").match(/[^\s"'`,]+/g) ?? [];
  sources.__rlzUtilityCandidates = [
    ...new Set(candidates.filter((token) =>
      utilityNames.some((name) => token === name || token.endsWith(`:${name}`))
    )),
  ].join("\n");
  return Response.json(sources);
}
