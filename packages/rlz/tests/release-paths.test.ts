import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import {
  generateReleaseBundle,
  type ReleaseBundle,
} from "../../registry/src/release-builder";
import { parseReleaseManifest } from "../src/registry/client";
import { getReleasePathError } from "@rlzee/registry";
import {
  COMMIT_A,
  fixtureRepo,
  makeBundle,
} from "./helpers/release-fixture";

const INVALID_PATHS = [
  "",
  "a//b",
  "../file",
  "/absolute/file",
  "C:/windows/file",
  "C:\\windows\\file",
  "components\\ui\\button.tsx",
  "components/%2e%2e/secret.tsx",
  "components/%5c..%5csecret.tsx",
  "components/./button.tsx",
  "components/ui/button.tsx/",
  "components/ui/button.tsx.",
  "components/ui/bad name.tsx",
  "components/ui/bad:name.tsx",
  "components/ui/CON",
  "components/ui/..",
  "//server/share/file",
  "components/ui/null\u0000byte.tsx",
  "components/ui/control\u0001char.tsx",
];

const VALID_PATHS = [
  "components/ui/button.tsx",
  "components/base/popup-arrow.tsx",
  "hooks/use-mobile.ts",
  "styles/globals.vite.css",
];

function parseBundleManifest(bundle: ReleaseBundle, raw: unknown) {
  return parseReleaseManifest(raw, {
    manifestUrl: "https://example.test/v1.0.0/registry.json",
    expectedVersion: bundle.manifest.version,
    expectedTag: bundle.manifest.release.tag,
  });
}

test("shared path validation accepts safe relative POSIX paths", () => {
  for (const value of VALID_PATHS) {
    assert.equal(getReleasePathError(value), null, value);
  }
});

test("builder and client reject the same unsafe paths", async (t) => {
  const clientRepo = await fixtureRepo(t);
  const validBundle = await makeBundle(clientRepo, {
    version: "1.0.0",
    commit: COMMIT_A,
  });

  const builderRepo = await fixtureRepo(t);
  const originalRegistry = JSON.parse(
    await readFile(path.join(builderRepo, "packages", "ui", "registry.json"), "utf8")
  );

  for (const invalidPath of INVALID_PATHS) {
    assert.notEqual(getReleasePathError(invalidPath), null, invalidPath);

    const modifiedRegistry = structuredClone(originalRegistry);
    modifiedRegistry.items.button.path = invalidPath;
    await writeFile(
      path.join(builderRepo, "packages", "ui", "registry.json"),
      JSON.stringify(modifiedRegistry, null, 2)
    );

    await assert.rejects(
      generateReleaseBundle({
        repoRoot: builderRepo,
        version: "1.0.0",
        commit: COMMIT_A,
        minCliVersion: "1.1.0",
      }),
      /Unsafe release file path/,
      `builder should reject ${invalidPath}`
    );

    const rawManifest = JSON.parse(validBundle.manifestJson);
    rawManifest.items.button.path = invalidPath;
    assert.throws(
      () => parseBundleManifest(validBundle, rawManifest),
      /Invalid item "button" path/,
      `client should reject item path ${invalidPath}`
    );

    rawManifest.items.button.path = "components/ui/button.tsx";
    rawManifest.files[invalidPath] = {
      asset: "safe-asset.txt",
      sha256: "0".repeat(64),
    };
    assert.throws(
      () => parseBundleManifest(validBundle, rawManifest),
      /Invalid file path/,
      `client should reject file path ${invalidPath}`
    );

    const styleManifest = JSON.parse(validBundle.manifestJson);
    styleManifest.styles.globals = invalidPath;
    assert.throws(
      () => parseBundleManifest(validBundle, styleManifest),
      /Invalid (style "globals" path|registry manifest)/,
      `client should reject style path ${invalidPath}`
    );
  }
});

test("builder and client reject unsafe component destination paths", async (t) => {
  const builderRepo = await fixtureRepo(t);
  const registryPath = path.join(builderRepo, "packages", "ui", "registry.json");
  const originalRegistry = JSON.parse(await readFile(registryPath, "utf8"));

  const clientRepo = await fixtureRepo(t);
  const bundle = await makeBundle(clientRepo, {
    version: "1.0.0",
    commit: COMMIT_A,
  });

  for (const invalidPath of INVALID_PATHS) {
    const modifiedRegistry = structuredClone(originalRegistry);
    modifiedRegistry.items.button.destPath = invalidPath;
    await writeFile(registryPath, JSON.stringify(modifiedRegistry, null, 2));

    await assert.rejects(
      generateReleaseBundle({
        repoRoot: builderRepo,
        version: "1.0.0",
        commit: COMMIT_A,
        minCliVersion: "1.1.0",
      }),
      /Unsafe release file path/,
      `builder should reject destPath ${invalidPath}`
    );

    const rawManifest = JSON.parse(bundle.manifestJson);
    rawManifest.items.button.destPath = invalidPath;
    assert.throws(
      () => parseBundleManifest(bundle, rawManifest),
      /Invalid item "button" destination path/,
      `client should reject destPath ${invalidPath}`
    );
  }
});

test("builder and client reject unsafe preset paths", async (t) => {
  const preset = {
    id: "fixture",
    name: "Fixture",
    type: "preset",
    version: "1.0.0",
    path: "presets/fixture.json",
    base: {
      typography: { letterSpacing: 0 },
      layout: { radius: 0.5 },
    },
    colors: [],
  };

  const builderRepo = await fixtureRepo(t);
  const registryPath = path.join(
    builderRepo,
    "packages",
    "ui",
    "registry.json"
  );
  const originalRegistry = JSON.parse(await readFile(registryPath, "utf8"));

  const clientRepo = await fixtureRepo(t);
  const clientRegistryPath = path.join(
    clientRepo,
    "packages",
    "ui",
    "registry.json"
  );
  const clientRegistry = JSON.parse(
    await readFile(clientRegistryPath, "utf8")
  );
  clientRegistry.presets.fixture = preset;
  await writeFile(clientRegistryPath, JSON.stringify(clientRegistry, null, 2));
  const validBundle = await makeBundle(clientRepo, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  assert.equal(validBundle.manifest.presets.fixture?.path, preset.path);

  for (const invalidPath of INVALID_PATHS) {
    const modifiedRegistry = structuredClone(originalRegistry);
    modifiedRegistry.presets = {
      fixture: { ...preset, path: invalidPath },
    };
    await writeFile(registryPath, JSON.stringify(modifiedRegistry, null, 2));

    await assert.rejects(
      generateReleaseBundle({
        repoRoot: builderRepo,
        version: "1.0.0",
        commit: COMMIT_A,
        minCliVersion: "1.1.0",
      }),
      /Unsafe release file path/,
      `builder should reject preset path ${JSON.stringify(invalidPath)}`
    );

    const rawManifest = JSON.parse(validBundle.manifestJson) as {
      presets: Record<string, { path: string }>;
    };
    rawManifest.presets.fixture!.path = invalidPath;
    assert.throws(
      () => parseBundleManifest(validBundle, rawManifest),
      /Invalid (preset "fixture" path|registry manifest)/,
      `client should reject preset path ${JSON.stringify(invalidPath)}`
    );
  }
});

test("a builder-generated valid manifest is accepted by the client", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });

  const parsed = parseBundleManifest(bundle, JSON.parse(bundle.manifestJson));
  assert.equal(parsed.version, "1.0.0");
  assert.ok(parsed.files["components/ui/button.tsx"]);
  assert.ok(parsed.files["styles/globals.css"]);
});
