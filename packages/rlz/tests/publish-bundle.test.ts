import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const cliPackagePath = path.join(repoRoot, "packages", "rlz", "package.json");
const cliDirectory = path.join(repoRoot, "packages", "rlz");
const bundlePath = path.join(cliDirectory, "dist", "index.js");
const internalPackageNames = [
  "@rlzee/fonts",
  "@rlzee/preset-transform",
  "@rlzee/registry",
];

type PackageJson = {
  name: string;
  private?: boolean;
  publishConfig?: Record<string, unknown>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
};

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

function listWorkspacePackages(): Array<{
  directory: string;
  manifest: PackageJson;
}> {
  const packages: Array<{ directory: string; manifest: PackageJson }> = [];

  for (const base of ["packages", "apps"]) {
    const baseDirectory = path.join(repoRoot, base);
    for (const entry of readdirSync(baseDirectory, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(baseDirectory, entry.name, "package.json");
      if (!existsSync(manifestPath)) continue;
      packages.push({
        directory: path.join(base, entry.name),
        manifest: readJson<PackageJson>(manifestPath),
      });
    }
  }

  return packages;
}

function getRuntimeModuleSpecifiers(source: string): string[] {
  const sourceFile = ts.createSourceFile(
    "index.js",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS
  );
  const specifiers = new Set<string>();

  const visit = (node: ts.Node): void => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.add(node.moduleSpecifier.text);
    }

    if (ts.isCallExpression(node)) {
      const isDynamicImport =
        node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire =
        ts.isIdentifier(node.expression) && node.expression.text === "require";
      const firstArgument = node.arguments[0];

      if (
        (isDynamicImport || isRequire) &&
        firstArgument &&
        ts.isStringLiteral(firstArgument)
      ) {
        specifiers.add(firstArgument.text);
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return [...specifiers].sort();
}

function getPackageName(specifier: string): string {
  if (specifier.startsWith("@")) {
    return specifier.split("/").slice(0, 2).join("/");
  }
  return specifier.split("/")[0]!;
}

function runPnpm(args: string[], cwd: string): string {
  const result = spawnSync("pnpm", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
    shell: process.platform === "win32",
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `pnpm ${args.join(" ")} failed with status ${result.status}\n${result.stdout}\n${result.stderr}`
    );
  }

  return result.stdout;
}

test("only rlz-ui is publishable and internal packages are private", () => {
  const workspacePackages = listWorkspacePackages();
  const publishable = workspacePackages.filter(
    ({ manifest }) => manifest.private !== true
  );

  assert.deepEqual(
    publishable.map(({ manifest }) => manifest.name),
    ["rlz-ui"]
  );

  const cli = readJson<PackageJson>(cliPackagePath);
  assert.equal(cli.private, undefined);
  assert.equal(cli.publishConfig?.access, "public");

  const rootManifest = readJson<PackageJson>(
    path.join(repoRoot, "package.json")
  );
  assert.equal(
    rootManifest.scripts?.["publish:cli"],
    "pnpm --filter ./packages/rlz publish"
  );

  for (const { manifest } of workspacePackages) {
    for (const [name, command] of Object.entries(manifest.scripts ?? {})) {
      assert.doesNotMatch(
        name,
        /^(?:pre|post)?publish(?:only)?$/i,
        `${manifest.name} must not define a ${name} script`
      );
      assert.doesNotMatch(
        command,
        /\b(?:npm|pnpm|yarn)\s+publish\b/i,
        `${manifest.name} script ${name} must not publish packages`
      );
    }
  }

  for (const name of internalPackageNames) {
    const workspacePackage = workspacePackages.find(
      ({ manifest }) => manifest.name === name
    );
    assert.ok(workspacePackage, `${name} workspace package missing`);
    assert.equal(workspacePackage.manifest.private, true);
    assert.equal(workspacePackage.manifest.publishConfig, undefined);
    assert.equal(workspacePackage.manifest.scripts?.publish, undefined);
  }
});

test("CLI runtime dependencies exclude internal workspace packages", () => {
  const cli = readJson<PackageJson>(cliPackagePath);
  const dependencies = cli.dependencies ?? {};
  const devDependencies = cli.devDependencies ?? {};

  for (const [name, version] of Object.entries(dependencies)) {
    assert.ok(
      !name.startsWith("@rlzee/"),
      `${name} must not be a published runtime dependency`
    );
    assert.ok(
      !version.startsWith("workspace:"),
      `${name} must not use the workspace protocol in dependencies`
    );
  }

  for (const name of [
    "@rlzee/fonts",
    "@rlzee/preset-transform",
    "@rlzee/registry",
  ]) {
    assert.equal(devDependencies[name], "workspace:^");
  }
});

test("packed npm artifact embeds internals and exposes only required runtime dependencies", () => {
  const packRoot = mkdtempSync(path.join(tmpdir(), "rlz-ui-package-"));
  const packDirectory = path.join(packRoot, "pack");
  const extractDirectory = path.join(packRoot, "extract");

  try {
    runPnpm(["run", "build"], cliDirectory);
    mkdirSync(packDirectory);
    mkdirSync(extractDirectory);
    runPnpm(["pack", "--pack-destination", packDirectory], cliDirectory);

    const tarballs = readdirSync(packDirectory).filter((name) =>
      name.endsWith(".tgz")
    );
    assert.equal(tarballs.length, 1, "expected exactly one packed tarball");

    const tarResult = spawnSync(
      "tar",
      [
        "-xzf",
        path.join(packDirectory, tarballs[0]!),
        "-C",
        extractDirectory,
      ],
      { encoding: "utf8" }
    );
    if (tarResult.error) throw tarResult.error;
    assert.equal(tarResult.status, 0, tarResult.stderr);

    const packageRoot = path.join(extractDirectory, "package");
    const packedManifest = readJson<PackageJson>(
      path.join(packageRoot, "package.json")
    );

    assert.equal(packedManifest.name, "rlz-ui");
    assert.equal(packedManifest.private, undefined);
    assert.equal(packedManifest.publishConfig?.access, "public");

    const dependencies = packedManifest.dependencies ?? {};
    for (const [name, version] of Object.entries(dependencies)) {
      assert.ok(
        !name.startsWith("@rlzee/"),
        `packed runtime dependency must not use the internal scope: ${name}`
      );
      assert.ok(
        !internalPackageNames.includes(name),
        `packed runtime dependency must not include ${name}`
      );
      assert.ok(
        !version.startsWith("workspace:"),
        `packed runtime dependency ${name} must not use the workspace protocol`
      );
    }

    const packedBundle = readFileSync(
      path.join(packageRoot, "dist", "index.js"),
      "utf8"
    );
    const packedDeclarations = readFileSync(
      path.join(packageRoot, "dist", "index.d.ts"),
      "utf8"
    );

    assert.ok(
      !packedDeclarations.startsWith("#!"),
      "declaration file must not contain a shebang"
    );
    assert.ok(
      !packedDeclarations.includes("@rlzee/"),
      "declaration file must not reference workspace packages"
    );

    const privatePackages = new Set(
      listWorkspacePackages()
        .filter(({ manifest }) => manifest.private === true)
        .map(({ manifest }) => manifest.name)
    );
    const builtins = new Set([
      ...builtinModules,
      ...builtinModules.map((name) => `node:${name}`),
    ]);
    const importedPackages = new Set<string>();

    for (const specifier of getRuntimeModuleSpecifiers(packedBundle)) {
      if (specifier.startsWith(".")) continue;
      if (specifier.startsWith("node:") || builtins.has(specifier)) continue;

      const packageName = getPackageName(specifier);
      assert.ok(
        !privatePackages.has(packageName),
        `packed bundle imports private workspace package ${specifier}`
      );
      importedPackages.add(packageName);
    }

    assert.deepEqual(
      [...importedPackages].sort(),
      Object.keys(dependencies).sort(),
      "packed runtime dependencies must exactly match the bundle imports"
    );
  } finally {
    rmSync(packRoot, { recursive: true, force: true });
  }
});

test(
  "CLI bundle has no runtime imports of private workspace packages",
  { skip: !existsSync(bundlePath) && "packages/rlz/dist/index.js is not built" },
  () => {
    const cli = readJson<PackageJson>(cliPackagePath);
    const dependencies = new Set(Object.keys(cli.dependencies ?? {}));
    const privatePackages = new Set(
      listWorkspacePackages()
        .filter(({ manifest }) => manifest.private === true)
        .map(({ manifest }) => manifest.name)
    );
    const builtins = new Set([
      ...builtinModules,
      ...builtinModules.map((name) => `node:${name}`),
    ]);
    const specifiers = getRuntimeModuleSpecifiers(
      readFileSync(bundlePath, "utf8")
    );

    for (const specifier of specifiers) {
      if (specifier.startsWith(".")) continue;
      if (specifier.startsWith("node:") || builtins.has(specifier)) continue;

      const packageName = getPackageName(specifier);
      assert.ok(
        !privatePackages.has(packageName),
        `bundle imports private workspace package ${specifier}`
      );
      assert.ok(
        dependencies.has(packageName),
        `bundle imports undeclared runtime dependency ${specifier}`
      );
    }
  }
);

test("workflows do not publish npm packages", () => {
  const workflowDirectory = path.join(repoRoot, ".github", "workflows");

  for (const file of readdirSync(workflowDirectory)) {
    if (!/\.ya?ml$/i.test(file)) continue;
    const contents = readFileSync(
      path.join(workflowDirectory, file),
      "utf8"
    );
    assert.doesNotMatch(
      contents,
      /\b(?:npm|pnpm|yarn)\s+publish\b/i,
      `${file} must not publish npm packages`
    );
    assert.doesNotMatch(
      contents,
      /\bchangeset\s+publish\b/i,
      `${file} must not publish with changesets`
    );
  }
});
