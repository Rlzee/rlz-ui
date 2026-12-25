/**
 * Regenerates `src/icon-catalog.ts` from the icon packages installed in the
 * documentation app. Run from the repository root:
 *
 *   node packages/registry/scripts/generate-icon-catalog.mjs
 *
 * The catalog keeps the canonical icon exports of each supported library and
 * the safe cross-library pairs whose normalized names match on both sides.
 * It deliberately contains no guessed mappings.
 */
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const docsRequire = createRequire(
  path.join(repoRoot, "apps", "docs", "package.json")
);

const Lucide = docsRequire("lucide-react");
const Tabler = docsRequire("@tabler/icons-react");

const lucideNames = Object.keys(Lucide.icons).sort((a, b) =>
  a.localeCompare(b)
);
const tablerNames = Object.keys(Tabler.icons).sort((a, b) =>
  a.localeCompare(b)
);

function normalizedKey(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .replace(/(\d)([a-zA-Z])/g, "$1-$2")
    .toLowerCase();
}

function uniqueByNormalizedKey(names, transform = (name) => name) {
  const seen = new Map();
  const duplicates = new Set();
  for (const raw of names) {
    const name = transform(raw);
    if (!name) continue;
    const key = normalizedKey(name);
    if (seen.has(key)) duplicates.add(key);
    else seen.set(key, { raw, name });
  }
  for (const key of duplicates) seen.delete(key);
  return new Map([...seen].map(([key, entry]) => [key, entry]));
}

const lucideByKey = uniqueByNormalizedKey(lucideNames);
const tablerByKey = uniqueByNormalizedKey(tablerNames, (name) =>
  name.startsWith("Icon") ? name.slice(4) : name
);

const pairs = [];
for (const [key, lucide] of lucideByKey) {
  const tabler = tablerByKey.get(key);
  if (tabler) pairs.push([lucide.raw, tabler.raw]);
}

// Existing registry metadata declares a handful of intentional equivalents
// whose names differ between libraries. They are curated mappings, not guesses.
const SPECIAL_EQUIVALENT_PAIRS = [
  ["LoaderCircle", "IconLoader"],
  ["CircleAlert", "IconAlertCircle"],
  ["Info", "IconInfoCircle"],
  ["TriangleAlert", "IconAlertTriangle"],
  ["PanelLeft", "IconLayoutSidebar"],
];
for (const [lucide, tabler] of SPECIAL_EQUIVALENT_PAIRS) {
  if (!lucideNames.includes(lucide))
    throw new Error(`Unknown Lucide special equivalent: ${lucide}`);
  if (!tablerNames.includes(tabler))
    throw new Error(`Unknown Tabler special equivalent: ${tabler}`);
  pairs.push([lucide, tabler]);
}
pairs.sort(([a], [b]) => a.localeCompare(b));

const equivalentByLucide = new Map();
for (const [lucide, tabler] of pairs) {
  if (equivalentByLucide.has(lucide))
    throw new Error(`Conflicting Lucide equivalent: ${lucide}`);
  equivalentByLucide.set(lucide, tabler);
}

// Every export declared in Registry metadata must remain part of the catalog.
const metadataSources = [
  "packages/ui/src/registry/components.ts",
  "packages/ui/src/registry/base_components.ts",
];
const declared = { lucide: new Set(), tabler: new Set() };
const declaredPairs = [];
for (const relative of metadataSources) {
  const text = await readFile(path.join(repoRoot, relative), "utf8");
  for (const match of text.matchAll(/lucide:\s*"([^"]+)"/g))
    declared.lucide.add(match[1]);
  for (const match of text.matchAll(/tabler:\s*"([^"]+)"/g))
    declared.tabler.add(match[1]);
  for (const match of text.matchAll(/libraries:\s*\{([^}]+)\}/g)) {
    const lucide = match[1].match(/lucide:\s*"([^"]+)"/)?.[1];
    const tabler = match[1].match(/tabler:\s*"([^"]+)"/)?.[1];
    if (lucide && tabler) declaredPairs.push([lucide, tabler]);
  }
}
for (const name of declared.lucide) {
  if (!lucideNames.includes(name))
    throw new Error(`Unknown Lucide export in registry metadata: ${name}`);
}
for (const name of declared.tabler) {
  if (!tablerNames.includes(name))
    throw new Error(`Unknown Tabler export in registry metadata: ${name}`);
}
for (const [lucide, tabler] of declaredPairs) {
  const equivalent = equivalentByLucide.get(lucide);
  if (equivalent !== tabler) {
    throw new Error(
      `Registry metadata maps Lucide "${lucide}" to Tabler "${tabler}", ` +
        `but the verified catalog equivalent is "${equivalent ?? "missing"}"`
    );
  }
}

// Dynamic import keys used by previews to load only the icon modules a bundle
// needs. Most keys follow one deterministic rule; the generator stores the few
// exceptions and verifies every exported icon resolves to its real component.
const lucideDynamic = (
  await import(
    pathToFileURL(
      path.join(repoRoot, "apps/docs/node_modules/lucide-react/dynamicIconImports.mjs")
    ).href
  )
).default;
const tablerDynamic = (
  await import(
    pathToFileURL(
      path.join(
        repoRoot,
        "apps/docs/node_modules/@tabler/icons-react/dist/esm/dynamic-imports.mjs"
      )
    ).href
  )
).default;

function normalizedImportKey(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .replace(/(\d)([a-zA-Z])/g, "$1-$2")
    .toLowerCase();
}

function alphanumeric(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function findImportKeyExceptions(names, stripPrefix, dynamicMap) {
  const byAlphanumeric = new Map();
  for (const key of Object.keys(dynamicMap)) {
    const normalized = alphanumeric(key);
    const entries = byAlphanumeric.get(normalized) ?? [];
    entries.push(key);
    byAlphanumeric.set(normalized, entries);
  }
  const exceptions = {};
  const baseName = (name) =>
    stripPrefix && name.startsWith("Icon") ? name.slice(4) : name;
  for (const name of names) {
    const base = baseName(name);
    if (normalizedImportKey(base) in dynamicMap) continue;
    const candidates = byAlphanumeric.get(alphanumeric(base)) ?? [];
    if (candidates.length !== 1)
      throw new Error(
        `Cannot resolve a unique dynamic import key for "${name}": ${candidates.join(", ")}`
      );
    const key = candidates[0];
    const module = await dynamicMap[key]();
    if (module.default?.displayName !== base)
      throw new Error(
        `Dynamic import key "${key}" for "${name}" resolved to "${module.default?.displayName}"`
      );
    exceptions[name] = key;
  }
  return exceptions;
}

const importKeyExceptions = {
  lucide: await findImportKeyExceptions(lucideNames, false, lucideDynamic),
  tabler: await findImportKeyExceptions(tablerNames, true, tablerDynamic),
};

const output = `/**
 * AUTO-GENERATED by \`packages/registry/scripts/generate-icon-catalog.mjs\`.
 * DO NOT EDIT: rerun the script after changing the icon package versions.
 *
 * Canonical exports of each supported icon library and the verified
 * cross-library pairs whose normalized names match on both sides.
 */
import type { IconLib } from "./icons";

const LUCIDE_NAMES = ${JSON.stringify(lucideNames.join(" "))};
const TABLER_NAMES = ${JSON.stringify(tablerNames.join(" "))};
const EQUIVALENT_PAIRS = ${JSON.stringify(
  pairs.map(([a, b]) => `${a}:${b}`).join(" ")
)};

const splitNames = (value: string) => (value ? value.split(" ") : []);

export const ICON_CATALOG_NAMES: Record<IconLib, readonly string[]> = {
  lucide: splitNames(LUCIDE_NAMES),
  tabler: splitNames(TABLER_NAMES),
};

const iconSets = new Map<IconLib, Set<string>>(
  Object.entries(ICON_CATALOG_NAMES).map(([library, names]) => [
    library as IconLib,
    new Set(names),
  ])
);

export function isKnownIconExport(library: IconLib, exportName: string) {
  return iconSets.get(library)?.has(exportName) ?? false;
}

const equivalents = new Map<IconLib, Map<string, string>>();
for (const pair of splitNames(EQUIVALENT_PAIRS)) {
  const [lucide, tabler] = pair.split(":");
  if (!lucide || !tabler) continue;
  const fromLucide = equivalents.get("lucide") ?? new Map<string, string>();
  fromLucide.set(lucide, tabler);
  equivalents.set("lucide", fromLucide);
  const fromTabler = equivalents.get("tabler") ?? new Map<string, string>();
  fromTabler.set(tabler, lucide);
  equivalents.set("tabler", fromTabler);
}

/** Returns the catalog-verified equivalent, or undefined when unsure. */
export function equivalentCatalogIcon(
  library: IconLib,
  exportName: string,
  targetLibrary: IconLib
): string | undefined {
  if (library === targetLibrary) return exportName;
  return equivalents.get(library)?.get(exportName);
}

const IMPORT_KEY_EXCEPTIONS: Record<IconLib, Record<string, string>> = ${JSON.stringify(importKeyExceptions)};

function normalizedImportKey(name: string) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\\d)/g, "$1-$2")
    .replace(/(\\d)([a-zA-Z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * Key of the library's dynamic icon loader for a catalog export. Preview
 * runtimes use it to import only the icons a bundle actually references.
 */
export function iconCatalogImportKey(
  library: IconLib,
  exportName: string
): string | undefined {
  if (!isKnownIconExport(library, exportName)) return undefined;
  const exception = IMPORT_KEY_EXCEPTIONS[library][exportName];
  if (exception) return exception;
  const base =
    library === "tabler" && exportName.startsWith("Icon")
      ? exportName.slice(4)
      : exportName;
  return normalizedImportKey(base);
}
`;
const target = path.join(here, "..", "src", "icon-catalog.ts");
await writeFile(target, output, "utf8");
console.log(
  `Generated ${path.relative(repoRoot, target)}: ${lucideNames.length} Lucide icons, ${tablerNames.length} Tabler icons, ${pairs.length} verified pairs.`
);
