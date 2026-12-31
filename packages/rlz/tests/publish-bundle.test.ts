import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const cliPackagePath = path.join(repoRoot, "packages", "rlz", "package.json");
const bundlePath = path.join(repoRoot, "packages", "rlz", "dist", "index.js");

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

  for (const name of [
    "@rlzee/fonts",
    "@rlzee/preset-transform",
    "@rlzee/registry",
  ]) {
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
