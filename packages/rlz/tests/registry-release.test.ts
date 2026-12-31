import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, type TestContext } from "node:test";
import {
  generateReleaseBundle,
  writeReleaseBundle,
  type ReleaseBundle,
} from "../../registry/src/release-builder";
import {
  assertCliCompatibility,
  assertSchemaVersionCompatible,
  getReleaseFile,
  resolveRegistryRelease,
} from "../src/registry/client";
import { downloadFile } from "../src/utils/get-ui-file";
import { installItem } from "../src/utils/install-item";
import {
  REGISTRY_LATEST_URL,
  REGISTRY_RELEASE_BASE_URL,
} from "../src/config";
import type { rlzConfig } from "../src/config/types";

const COMMIT_A = "a".repeat(40);
const COMMIT_B = "b".repeat(40);
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);

const BUTTON_V1 = `const marker = "button-v1";\nexport function Button() {\n  return <button data-slot="button">{marker}</button>;\n}\n`;
const BUTTON_V2 = `const marker = "button-v2";\nexport function Button() {\n  return <button data-slot="button">{marker}</button>;\n}\n`;
const HELPER_SOURCE = `export function helper() {\n  return true;\n}\n`;
const GLOBALS_CSS = `/* globals */\n`;
const GLOBALS_VITE_CSS = `/* globals vite */\n`;

type Route = {
  status?: number;
  body?: string | Buffer;
};

async function writeFixtureRepo(
  repoRoot: string,
  {
    buttonSource = BUTTON_V1,
    helperSource = HELPER_SOURCE,
  }: { buttonSource?: string; helperSource?: string } = {}
) {
  const uiRoot = path.join(repoRoot, "packages", "ui");
  await mkdir(path.join(uiRoot, "src", "components", "ui"), {
    recursive: true,
  });
  await mkdir(path.join(uiRoot, "src", "hooks"), { recursive: true });
  await mkdir(path.join(uiRoot, "src", "styles"), { recursive: true });

  await writeFile(
    path.join(uiRoot, "registry.json"),
    JSON.stringify(
      {
        schemaVersion: 1,
        items: {
          button: {
            id: "button",
            name: "Button",
            type: "component",
            version: "1.0.0",
            path: "components/ui/button.tsx",
            dependencies: [],
            registryDependencies: ["helper"],
          },
          helper: {
            id: "helper",
            name: "helper",
            type: "hook",
            version: "1.0.0",
            path: "hooks/helper.ts",
          },
        },
        presets: {},
      },
      null,
      2
    )
  );
  await writeFile(
    path.join(uiRoot, "src", "components", "ui", "button.tsx"),
    buttonSource
  );
  await writeFile(
    path.join(uiRoot, "src", "hooks", "helper.ts"),
    helperSource
  );
  await writeFile(
    path.join(uiRoot, "src", "styles", "globals.css"),
    GLOBALS_CSS
  );
  await writeFile(
    path.join(uiRoot, "src", "styles", "globals.vite.css"),
    GLOBALS_VITE_CSS
  );
}

async function fixtureRepo(t: TestContext) {
  const repoRoot = await mkdtemp(path.join(tmpdir(), "rlz-release-repo-"));
  t.after(() => rm(repoRoot, { recursive: true, force: true }));
  await writeFixtureRepo(repoRoot);
  return repoRoot;
}

function makeBundle(
  repoRoot: string,
  {
    version = "1.0.0",
    commit = COMMIT_A,
    minCliVersion = "1.1.0",
  }: { version?: string; commit?: string; minCliVersion?: string } = {}
) {
  return generateReleaseBundle({
    repoRoot,
    version,
    commit,
    minCliVersion,
  });
}

function registerBundle(
  routes: Record<string, Route>,
  prefix: string,
  bundle: ReleaseBundle
) {
  routes[`${prefix}/registry.json`] = { body: bundle.manifestJson };
  for (const asset of bundle.assets) {
    routes[`${prefix}/${asset.asset}`] = { body: asset.contents };
  }
}

async function startServer(
  t: TestContext,
  routes: Record<string, Route>
) {
  const requests: string[] = [];

  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    requests.push(pathname);
    const route = routes[pathname];

    if (!route) {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("Not found");
      return;
    }

    response.writeHead(route.status ?? 200, {
      "content-type": pathname.endsWith(".json")
        ? "application/json"
        : "text/plain",
    });
    response.end(route.body ?? "");
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections?.();
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );

  const { port } = server.address() as AddressInfo;
  return {
    origin: `http://127.0.0.1:${port}`,
    requests,
  };
}

async function makeTempDir(t: TestContext, prefix: string) {
  const dir = await mkdtemp(path.join(tmpdir(), prefix));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function installConfig(): rlzConfig {
  return {
    framework: "next",
    dirs: { root: "src" },
    css: "src/app/globals.css",
    aliases: {
      components: "@/components",
      hooks: "@/hooks",
      lib: "@/lib",
    },
    icons: "lucide",
  };
}

async function installButtonFromRelease(
  t: TestContext,
  release: Awaited<ReturnType<typeof resolveRegistryRelease>>
) {
  const cwd = await makeTempDir(t, "rlz-install-");
  const dirs = {
    components: path.join(cwd, "components"),
    hooks: path.join(cwd, "hooks"),
  };
  const item = release.manifest.items.button!;
  const outcome = await installItem({
    item,
    registry: release.manifest,
    release,
    dirs,
    config: installConfig(),
    cwd,
  });

  return {
    outcome,
    buttonPath: path.join(dirs.components, "ui", "button.tsx"),
    helperPath: path.join(dirs.hooks, "helper.ts"),
  };
}

test("installs a component and its dependency from the latest stable release", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });
  const routes: Record<string, Route> = { "/latest.json": { body: bundle.latestJson } };
  registerBundle(routes, "/download/v1.2.0", bundle);
  const server = await startServer(t, routes);

  const release = await resolveRegistryRelease({
    latestUrl: `${server.origin}/latest.json`,
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  });

  assert.equal(release.version, "1.2.0");
  assert.equal(release.tag, "v1.2.0");
  assert.equal(release.commit, COMMIT_B);

  const installed = await installButtonFromRelease(t, release);
  assert.equal(installed.outcome, "added");
  assert.match(await readFile(installed.buttonPath, "utf8"), /button-v1/);
  assert.equal(await readFile(installed.helperPath, "utf8"), HELPER_SOURCE);

  assert.equal(
    server.requests.filter((pathname) => pathname === "/latest.json").length,
    1
  );
  assert.equal(
    server.requests.filter((pathname) => pathname.endsWith("/registry.json"))
      .length,
    1
  );
});

test("installs from a pinned older release even when a newer stable exists", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const oldBundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  await writeFixtureRepo(repoRoot, { buttonSource: BUTTON_V2 });
  const newBundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });

  const routes: Record<string, Route> = {
    "/latest.json": { body: newBundle.latestJson },
  };
  registerBundle(routes, "/download/v1.0.0", oldBundle);
  registerBundle(routes, "/download/v1.2.0", newBundle);
  const server = await startServer(t, routes);

  const release = await resolveRegistryRelease({
    version: "1.0.0",
    latestUrl: `${server.origin}/latest.json`,
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  });

  assert.equal(release.tag, "v1.0.0");
  const installed = await installButtonFromRelease(t, release);
  assert.match(await readFile(installed.buttonPath, "utf8"), /button-v1/);
  assert.ok(
    server.requests.every(
      (pathname) =>
        pathname !== "/latest.json" && !pathname.includes("/v1.2.0/")
    )
  );
});

test("an older CLI rejects a newer registry schemaVersion", () => {
  assert.throws(
    () =>
      assertSchemaVersionCompatible(
        2,
        1,
        "https://example.test/v1.2.0/registry.json",
        "1.0.0"
      ),
    /schemaVersion 2.*Update rlz-ui/
  );

  assert.throws(
    () =>
      assertSchemaVersionCompatible(
        1,
        2,
        "https://example.test/v1.2.0/registry.json",
        "1.1.0"
      ),
    /schemaVersion 1.*not supported/
  );
});

test("rejects a release that requires a newer CLI version", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
    minCliVersion: "9.0.0",
  });
  const routes: Record<string, Route> = { "/latest.json": { body: bundle.latestJson } };
  registerBundle(routes, "/download/v1.2.0", bundle);
  const server = await startServer(t, routes);

  await assert.rejects(
    resolveRegistryRelease({
      latestUrl: `${server.origin}/latest.json`,
      releaseBaseUrl: `${server.origin}/download`,
      cliVersion: "1.1.0",
    }),
    /requires rlz-ui >= 9\.0\.0.*Update rlz-ui/
  );

  assert.throws(
    () =>
      assertCliCompatibility(
        { ...bundle.manifest, minCliVersion: "2.0.0" },
        "1.1.0"
      ),
    /requires rlz-ui >= 2\.0\.0/
  );
});

test("reports missing component metadata and missing release files explicitly", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });

  const missingEntry = structuredClone(bundle.manifest);
  delete missingEntry.files["components/ui/button.tsx"];
  const missingRoutes: Record<string, Route> = {
    "/download/v1.2.0/registry.json": {
      body: `${JSON.stringify(missingEntry, null, 2)}\n`,
    },
  };
  const missingServer = await startServer(t, missingRoutes);

  await assert.rejects(
    resolveRegistryRelease({
      version: "1.2.0",
      releaseBaseUrl: `${missingServer.origin}/download`,
      cliVersion: "1.1.0",
    }),
    /missing the file entry for item "button"/
  );

  const routes: Record<string, Route> = {};
  registerBundle(routes, "/download/v1.2.0", bundle);
  const buttonAsset = bundle.manifest.files["components/ui/button.tsx"]!.asset;
  delete routes[`/download/v1.2.0/${buttonAsset}`];
  const server = await startServer(t, routes);

  const release = await resolveRegistryRelease({
    version: "1.2.0",
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  });

  assert.throws(
    () => getReleaseFile(release, "components/missing.tsx"),
    /missing from registry release v1\.2\.0/
  );

  const destination = path.join(await makeTempDir(t, "rlz-missing-"), "button.tsx");
  const file = getReleaseFile(release, "components/ui/button.tsx");
  await assert.rejects(
    downloadFile(file.url, destination, { expectedSha256: file.sha256 }),
    /HTTP 404/
  );
  await assert.rejects(readFile(destination), /ENOENT/);
});

test("handles network failures and checksum mismatches without leaving partial files", async (t) => {
  const destinationDir = await makeTempDir(t, "rlz-download-");
  const destination = path.join(destinationDir, "button.tsx");

  await assert.rejects(
    downloadFile("https://example.invalid/button.tsx", destination, {
      fetchImpl: async () => {
        throw new Error("socket hang up");
      },
    }),
    /Network error while fetching/
  );
  await assert.rejects(readFile(destination), /ENOENT/);

  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });
  const routes: Record<string, Route> = {};
  registerBundle(routes, "/download/v1.2.0", bundle);
  const server = await startServer(t, routes);

  const release = await resolveRegistryRelease({
    version: "1.2.0",
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  });
  const file = getReleaseFile(release, "components/ui/button.tsx");
  await assert.rejects(
    downloadFile(file.url, destination, {
      expectedSha256: "0".repeat(64),
    }),
    /Checksum mismatch/
  );
  await assert.rejects(readFile(destination), /ENOENT/);
});

test("every resource of an installation comes from the single resolved release", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const oldBundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  await writeFixtureRepo(repoRoot, { buttonSource: BUTTON_V2 });
  const newBundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });

  const routes: Record<string, Route> = {
    "/download/v1.2.0/registry.json": {
      status: 500,
      body: "current release is broken",
    },
  };
  registerBundle(routes, "/download/v1.0.0", oldBundle);
  registerBundle(routes, "/download/v1.2.0", newBundle);
  const server = await startServer(t, routes);

  const release = await resolveRegistryRelease({
    version: "1.0.0",
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  });
  const installed = await installButtonFromRelease(t, release);
  assert.match(await readFile(installed.buttonPath, "utf8"), /button-v1/);

  const css = getReleaseFile(release, release.manifest.styles.globals);
  const cssDestination = path.join(
    await makeTempDir(t, "rlz-css-"),
    "globals.css"
  );
  await downloadFile(css.url, cssDestination, { expectedSha256: css.sha256 });
  assert.equal(await readFile(cssDestination, "utf8"), GLOBALS_CSS);

  const lifecycleRequests = server.requests.filter((pathname) =>
    pathname.endsWith("/lifecycle.json")
  );
  assert.equal(lifecycleRequests.length, 1);
  const assetRequests = server.requests.filter(
    (pathname) =>
      pathname !== "/download/v1.0.0/registry.json" &&
      !pathname.endsWith("/lifecycle.json")
  );
  assert.ok(assetRequests.length >= 3);
  assert.ok(
    assetRequests.every((pathname) => pathname.startsWith("/download/v1.0.0/"))
  );
  assert.ok(server.requests.every((pathname) => !pathname.includes("/main/")));
});

test("rejects invalid JSON and invalid release manifests explicitly", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });
  const routes: Record<string, Route> = {
    "/download/v1.2.0/registry.json": { body: "{not json" },
  };
  const server = await startServer(t, routes);

  await assert.rejects(
    resolveRegistryRelease({
      version: "1.2.0",
      releaseBaseUrl: `${server.origin}/download`,
    }),
    /Invalid JSON from/
  );

  const invalidRoutes: Record<string, Route> = {
    "/download/v1.2.0/registry.json": {
      body: JSON.stringify({ schemaVersion: 2, version: "1.2.0" }),
    },
  };
  const invalidServer = await startServer(t, invalidRoutes);
  await assert.rejects(
    resolveRegistryRelease({
      version: "1.2.0",
      releaseBaseUrl: `${invalidServer.origin}/download`,
    }),
    /Invalid registry manifest/
  );
  assert.ok(bundle.manifest.files["components/ui/button.tsx"]);
});

test("no stable registry download URL points to main", async () => {
  for (const url of [REGISTRY_LATEST_URL, REGISTRY_RELEASE_BASE_URL]) {
    assert.doesNotMatch(url, /\/main(?:\/|$)/);
    assert.doesNotMatch(url, /raw\.githubusercontent\.com/);
  }

  const configSource = await readFile(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/config.ts"),
    "utf8"
  );
  assert.doesNotMatch(configSource, /\/main(?:\/|$)/);
});

test("changing main does not modify an already generated release", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const frozen = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });

  await writeFixtureRepo(repoRoot, { buttonSource: BUTTON_V2 });
  const next = await makeBundle(repoRoot, {
    version: "1.1.0",
    commit: COMMIT_B,
  });

  assert.notEqual(frozen.manifestJson, next.manifestJson);
  const routes: Record<string, Route> = {
    "/latest.json": { body: next.latestJson },
  };
  registerBundle(routes, "/download/v1.0.0", frozen);
  registerBundle(routes, "/download/v1.1.0", next);
  const server = await startServer(t, routes);

  const release = await resolveRegistryRelease({
    version: "1.0.0",
    latestUrl: `${server.origin}/latest.json`,
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  });
  const installed = await installButtonFromRelease(t, release);
  assert.match(await readFile(installed.buttonPath, "utf8"), /button-v1/);

  const file = getReleaseFile(release, "components/ui/button.tsx");
  const downloaded = path.join(await makeTempDir(t, "rlz-old-"), "button.tsx");
  await downloadFile(file.url, downloaded, { expectedSha256: file.sha256 });
  assert.match(await readFile(downloaded, "utf8"), /button-v1/);
});

test("release generation is deterministic and includes every UI source file", async (t) => {
  const first = await generateReleaseBundle({
    repoRoot: REPO_ROOT,
    version: "1.0.0",
    commit: COMMIT_A,
    minCliVersion: "1.1.0",
  });
  const second = await generateReleaseBundle({
    repoRoot: REPO_ROOT,
    version: "1.0.0",
    commit: COMMIT_A,
    minCliVersion: "1.1.0",
  });

  assert.equal(first.manifestJson, second.manifestJson);
  assert.equal(first.latestJson, second.latestJson);
  assert.equal(first.checksums, second.checksums);
  assert.deepEqual(first.assets, second.assets);

  assert.ok(first.manifest.files["components/ui/button.tsx"]);
  assert.ok(first.manifest.files["styles/globals.css"]);
  assert.ok(first.manifest.files["styles/globals.vite.css"]);
  for (const item of Object.values(first.manifest.items)) {
    assert.ok(
      first.manifest.files[item.path],
      `manifest should include ${item.path}`
    );
  }

  const outA = await makeTempDir(t, "rlz-release-a-");
  const outB = await makeTempDir(t, "rlz-release-b-");
  await writeReleaseBundle(first, outA);
  await writeReleaseBundle(second, outB);

  const filesA = (await readdir(outA)).sort();
  const filesB = (await readdir(outB)).sort();
  assert.deepEqual(filesA, filesB);
  for (const file of filesA) {
    assert.deepEqual(
      await readFile(path.join(outA, file)),
      await readFile(path.join(outB, file))
    );
  }
});
