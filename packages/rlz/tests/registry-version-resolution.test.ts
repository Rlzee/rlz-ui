import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { addCommand } from "../src/commands/items/add";
import { infoCommand } from "../src/commands/items/info";
import { listCommand } from "../src/commands/items/list";
import { initCommand } from "../src/commands/init/index";
import { selectRegistryVersion } from "../src/registry/client";
import { readRegistry } from "../src/utils/read-registry";
import {
  BUTTON_V2,
  COMMIT_A,
  COMMIT_B,
  fixtureRepo,
  installMockFetch,
  makeBundle,
  registerBundle,
  registerLatest,
  startServer,
  writeFixtureRepo,
  type Route,
} from "./helpers/release-fixture";

async function makeProject(t: TestContext, config?: object) {
  const cwd = await mkdtemp(path.join(tmpdir(), "rlz-version-project-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  if (config) {
    await writeFile(
      path.join(cwd, "rlz.config.json"),
      JSON.stringify(config, null, 2)
    );
  }
  return cwd;
}

function installConfig(registryVersion?: string) {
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
    ...(registryVersion ? { registryVersion } : {}),
  };
}

async function createProjectPackages(cwd: string) {
  await writeFile(
    path.join(cwd, "package.json"),
    JSON.stringify(
      {
        name: "fixture-project",
        private: true,
        dependencies: {
          next: "15.0.0",
          react: "19.0.0",
          "react-dom": "19.0.0",
          "lucide-react": "0.0.0",
        },
        devDependencies: {
          typescript: "5.5.0",
          tailwindcss: "4.0.0",
        },
      },
      null,
      2
    )
  );
  await writeFile(path.join(cwd, "tsconfig.json"), "{}\n");
  await mkdir(path.join(cwd, "src"), { recursive: true });
}

const GITHUB_REPO_PREFIX = "/Rlzee/rlz-ui";

function repoPath(suffix: string) {
  return `${GITHUB_REPO_PREFIX}${suffix}`;
}

async function commandFixture(t: TestContext) {
  const repoRoot = await fixtureRepo(t);
  const oldBundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  await writeFixtureRepo(repoRoot, { buttonSource: BUTTON_V2 });
  const newBundle = await makeBundle(repoRoot, {
    version: "2.0.0",
    commit: COMMIT_B,
  });

  const routes: Record<string, Route> = {};
  routes[repoPath("/releases/latest/download/latest.json")] = {
    body: newBundle.latestJson,
  };
  registerBundle(routes, repoPath("/releases/download/v1.0.0"), oldBundle);
  registerBundle(routes, repoPath("/releases/download/v2.0.0"), newBundle);

  const mock = installMockFetch(routes);
  t.after(() => mock.restore());

  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));

  return { repoRoot, oldBundle, newBundle, routes, mock };
}

function manifestRequests(requests: string[]) {
  return requests.filter((request) => request.endsWith("/registry.json"));
}

test("registry version precedence is explicit > env > config > latest", () => {
  assert.equal(
    selectRegistryVersion({
      explicitVersion: "3.0.0",
      envVersion: "2.0.0",
      configVersion: "1.0.0",
    }),
    "3.0.0"
  );
  assert.equal(
    selectRegistryVersion({
      explicitVersion: "  ",
      envVersion: "2.0.0",
      configVersion: "1.0.0",
    }),
    "2.0.0"
  );
  assert.equal(
    selectRegistryVersion({ configVersion: "1.0.0" }),
    "1.0.0"
  );
  assert.equal(selectRegistryVersion({}), undefined);
});

test("readRegistry honors config pin, latest fallback, env and explicit overrides", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const oldBundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  await writeFixtureRepo(repoRoot, { buttonSource: BUTTON_V2 });
  const newBundle = await makeBundle(repoRoot, {
    version: "2.0.0",
    commit: COMMIT_B,
  });

  const routes: Record<string, Route> = {};
  registerLatest(routes, newBundle);
  registerBundle(routes, "/download/v1.0.0", oldBundle);
  registerBundle(routes, "/download/v2.0.0", newBundle);
  const server = await startServer(t, routes);
  const baseOptions = {
    latestUrl: `${server.origin}/latest.json`,
    releaseBaseUrl: `${server.origin}/download`,
    cliVersion: "1.1.0",
  };

  const pinnedProject = await makeProject(t, { registryVersion: "1.0.0" });
  const pinned = await readRegistry({
    ...baseOptions,
    cwd: pinnedProject,
    env: {},
  });
  assert.equal(pinned.version, "1.0.0");
  assert.ok(server.requests.every((p) => !p.includes("latest.json")));
  assert.ok(
    server.requests
      .filter((p) => !p.endsWith("/lifecycle.json"))
      .every((p) => p.startsWith("/download/v1.0.0/"))
  );
  assert.equal(
    server.requests.filter((p) => p.endsWith("/lifecycle.json")).length,
    1
  );

  const unconfiguredProject = await makeProject(t);
  const latest = await readRegistry({
    ...baseOptions,
    cwd: unconfiguredProject,
    env: {},
  });
  assert.equal(latest.version, "2.0.0");

  const envOverride = await readRegistry({
    ...baseOptions,
    cwd: pinnedProject,
    env: { RLZ_REGISTRY_VERSION: "2.0.0" },
  });
  assert.equal(envOverride.version, "2.0.0");

  const explicitOverride = await readRegistry({
    ...baseOptions,
    cwd: pinnedProject,
    env: { RLZ_REGISTRY_VERSION: "1.0.0" },
    version: "2.0.0",
  });
  assert.equal(explicitOverride.version, "2.0.0");
});

test("list uses rlz.config.json registryVersion, latest fallback and explicit override", async (t) => {
  const { mock } = await commandFixture(t);
  const pinnedProject = await makeProject(t, installConfig("1.0.0"));
  process.chdir(pinnedProject);

  listCommand.setOptionValue("registryVersion", undefined);
  await listCommand.parseAsync(["node", "rlz-ui"]);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);
  assert.ok(mock.requests.every((r) => !r.endsWith("/latest.json")));

  mock.requests.length = 0;
  listCommand.setOptionValue("registryVersion", undefined);
  await listCommand.parseAsync([
    "node",
    "rlz-ui",
    "--registry-version",
    "2.0.0",
  ]);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v2.0.0/registry.json"),
  ]);

  const originalEnvVersion = process.env.RLZ_REGISTRY_VERSION;
  process.env.RLZ_REGISTRY_VERSION = "2.0.0";
  try {
    mock.requests.length = 0;
    listCommand.setOptionValue("registryVersion", undefined);
    await listCommand.parseAsync(["node", "rlz-ui"]);
    assert.deepEqual(manifestRequests(mock.requests), [
      repoPath("/releases/download/v2.0.0/registry.json"),
    ]);
  } finally {
    if (originalEnvVersion === undefined) {
      delete process.env.RLZ_REGISTRY_VERSION;
    } else {
      process.env.RLZ_REGISTRY_VERSION = originalEnvVersion;
    }
  }

  const unconfiguredProject = await makeProject(t, installConfig());
  process.chdir(unconfiguredProject);
  mock.requests.length = 0;
  listCommand.setOptionValue("registryVersion", undefined);
  await listCommand.parseAsync(["node", "rlz-ui"]);
  assert.ok(
    mock.requests.includes(repoPath("/releases/latest/download/latest.json"))
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v2.0.0/registry.json"),
  ]);
});

test("info uses rlz.config.json registryVersion and explicit override", async (t) => {
  const { mock } = await commandFixture(t);
  const project = await makeProject(t, installConfig("1.0.0"));
  process.chdir(project);

  infoCommand.setOptionValue("registryVersion", undefined);
  await infoCommand.parseAsync(["node", "rlz-ui", "button"]);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);

  mock.requests.length = 0;
  infoCommand.setOptionValue("registryVersion", undefined);
  await infoCommand.parseAsync([
    "node",
    "rlz-ui",
    "button",
    "--registry-version",
    "2.0.0",
  ]);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v2.0.0/registry.json"),
  ]);

  const unconfiguredProject = await makeProject(t, installConfig());
  process.chdir(unconfiguredProject);
  mock.requests.length = 0;
  infoCommand.setOptionValue("registryVersion", undefined);
  await infoCommand.parseAsync(["node", "rlz-ui", "button"]);
  assert.ok(
    mock.requests.includes(repoPath("/releases/latest/download/latest.json"))
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v2.0.0/registry.json"),
  ]);
});

test("add installs every resource from the configured release", async (t) => {
  const { mock } = await commandFixture(t);
  const project = await makeProject(t, installConfig("1.0.0"));
  await createProjectPackages(project);
  process.chdir(project);

  addCommand.setOptionValue("registryVersion", undefined);
  addCommand.setOptionValue("overwrite", undefined);
  await addCommand.parseAsync(["node", "rlz-ui", "button"]);

  const installed = await readFile(
    path.join(project, "src", "components", "ui", "button.tsx"),
    "utf8"
  );
  assert.match(installed, /button-v1/);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);
  const assetRequests = mock.requests.filter((r) =>
    r.startsWith(repoPath("/releases/download/"))
  );
  assert.ok(assetRequests.length >= 3);
  assert.ok(
    assetRequests.every((r) =>
      r.startsWith(repoPath("/releases/download/v1.0.0/"))
    )
  );
  assert.ok(mock.requests.every((r) => !r.endsWith("/latest.json")));

  const overrideProject = await makeProject(t, installConfig("1.0.0"));
  await createProjectPackages(overrideProject);
  process.chdir(overrideProject);
  mock.requests.length = 0;
  addCommand.setOptionValue("registryVersion", undefined);
  addCommand.setOptionValue("overwrite", undefined);
  await addCommand.parseAsync([
    "node",
    "rlz-ui",
    "button",
    "--registry-version",
    "2.0.0",
  ]);
  assert.match(
    await readFile(
      path.join(overrideProject, "src", "components", "ui", "button.tsx"),
      "utf8"
    ),
    /button-v2/
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v2.0.0/registry.json"),
  ]);
  assert.ok(
    mock.requests
      .filter((r) => r.startsWith(repoPath("/releases/download/")))
      .every((r) =>
        r.startsWith(repoPath("/releases/download/v2.0.0/"))
      )
  );

  const latestProject = await makeProject(t, installConfig());
  await createProjectPackages(latestProject);
  process.chdir(latestProject);
  mock.requests.length = 0;
  addCommand.setOptionValue("registryVersion", undefined);
  addCommand.setOptionValue("overwrite", undefined);
  await addCommand.parseAsync(["node", "rlz-ui", "button"]);
  assert.match(
    await readFile(
      path.join(latestProject, "src", "components", "ui", "button.tsx"),
      "utf8"
    ),
    /button-v2/
  );
  assert.ok(
    mock.requests.includes(repoPath("/releases/latest/download/latest.json"))
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v2.0.0/registry.json"),
  ]);
});

test("init resolves the configured release and lets an explicit override win", async (t) => {
  const { mock, routes } = await commandFixture(t);
  const project = await makeProject(t, installConfig("1.0.0"));
  await createProjectPackages(project);
  process.chdir(project);

  // Make each probed manifest unavailable so init stops right after registry
  // resolution, before interactive prompts run. Keep latest.json available so
  // the no-config case can prove it falls back to latest.
  delete routes[repoPath("/releases/download/v1.0.0/registry.json")];
  delete routes[repoPath("/releases/download/v2.0.0/registry.json")];

  const originalExit = process.exit;
  let exitCode: number | undefined;
  const exitSignal = new Error("process.exit intercepted");
  process.exit = ((code?: number) => {
    exitCode = code;
    throw exitSignal;
  }) as typeof process.exit;

  try {
    mock.requests.length = 0;
    initCommand.setOptionValue("registryVersion", undefined);
    await assert.rejects(
      initCommand.parseAsync(["node", "rlz-ui"]),
      /process\.exit intercepted/
    );
    assert.equal(exitCode, 1);
    assert.deepEqual(manifestRequests(mock.requests), [
      repoPath("/releases/download/v1.0.0/registry.json"),
    ]);

    mock.requests.length = 0;
    initCommand.setOptionValue("registryVersion", undefined);
    await assert.rejects(
      initCommand.parseAsync([
        "node",
        "rlz-ui",
        "--registry-version",
        "2.0.0",
      ]),
      /process\.exit intercepted/
    );
    assert.equal(exitCode, 1);
    assert.deepEqual(manifestRequests(mock.requests), [
      repoPath("/releases/download/v2.0.0/registry.json"),
    ]);
    assert.ok(mock.requests.every((r) => !r.endsWith("/latest.json")));

    const latestProject = await makeProject(t, installConfig());
    await createProjectPackages(latestProject);
    process.chdir(latestProject);
    mock.requests.length = 0;
    exitCode = undefined;
    initCommand.setOptionValue("registryVersion", undefined);
    await assert.rejects(
      initCommand.parseAsync(["node", "rlz-ui"]),
      /process\.exit intercepted/
    );
    assert.equal(exitCode, 1);
    assert.ok(
      mock.requests.includes(repoPath("/releases/latest/download/latest.json"))
    );
    assert.deepEqual(manifestRequests(mock.requests), [
      repoPath("/releases/download/v2.0.0/registry.json"),
    ]);
  } finally {
    process.exit = originalExit;
  }
});
