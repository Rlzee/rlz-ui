import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import {
  ACTIVE_REGISTRY_LIFECYCLE,
  RegistryLifecycleOverlaySchema,
  RegistryLifecycleSchema,
  resolveEffectiveRegistryLifecycle,
} from "../../registry/src/lifecycle";
import {
  generateReleaseBundle,
  loadLifecycleOverlay,
  serializeLifecycleOverlay,
  writeReleaseBundle,
  type ReleaseBundle,
} from "../../registry/src/release-builder";
import { addCommand } from "../src/commands/items/add";
import { infoCommand } from "../src/commands/items/info";
import { listCommand } from "../src/commands/items/list";
import { initCommand } from "../src/commands/init/index";
import {
  parseReleaseManifest,
  resolveRegistryRelease,
} from "../src/registry/client";
import { RegistryBlockedError } from "../src/registry/lifecycle";
import { readConfigRegistryVersion } from "../src/config/read";
import {
  BUTTON_V2,
  COMMIT_A,
  COMMIT_B,
  fixtureRepo,
  installMockFetch,
  makeBundle,
  registerBundle,
  startServer,
  writeFixtureRepo,
  type Route,
} from "./helpers/release-fixture";

const DEPRECATED_LIFECYCLE = {
  status: "deprecated" as const,
  deprecatedAt: "2027-03-01T00:00:00.000Z",
  sunsetAt: "2027-06-01T00:00:00.000Z",
  recommendedVersion: "1.3.0",
  message: "This registry version is no longer actively maintained.",
};

const BLOCKED_LIFECYCLE = {
  status: "blocked" as const,
  blockedAt: "2027-03-01T00:00:00.000Z",
  recommendedVersion: "1.2.0",
  message: "This version contains a critical security issue.",
};

const GITHUB_REPO_PREFIX = "/Rlzee/rlz-ui";
const LATEST_ROUTE = `${GITHUB_REPO_PREFIX}/releases/latest/download/latest.json`;
const LIFECYCLE_ROUTE = `${GITHUB_REPO_PREFIX}/releases/latest/download/lifecycle.json`;

function repoPath(suffix: string) {
  return `${GITHUB_REPO_PREFIX}${suffix}`;
}

function stripAnsi(value: string) {
  return value.replace(/\u001b\[[0-9;]*m/g, "");
}

function manifestRequests(requests: string[]) {
  return requests.filter((request) => request.endsWith("/registry.json"));
}

function assetRequests(requests: string[], version: string) {
  return requests.filter(
    (request) =>
      request.startsWith(
        repoPath(`/releases/download/v${version}/`)
      ) && !request.endsWith("/registry.json")
  );
}

async function writeLifecycleConfig(
  repoRoot: string,
  versions: Record<string, unknown>
) {
  await writeFile(
    path.join(repoRoot, "registry-lifecycle.json"),
    `${JSON.stringify({ schemaVersion: 1, versions }, null, 2)}\n`
  );
}

function registerLegacyBundle(
  routes: Record<string, Route>,
  prefix: string,
  bundle: ReleaseBundle
) {
  const legacyManifest = JSON.parse(bundle.manifestJson) as Record<
    string,
    unknown
  >;
  delete legacyManifest.lifecycle;
  routes[`${prefix}/registry.json`] = {
    body: `${JSON.stringify(legacyManifest, null, 2)}\n`,
  };
  for (const asset of bundle.assets) {
    routes[`${prefix}/${asset.asset}`] = { body: asset.contents };
  }
}

function captureConsoleLog() {
  const originalLog = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => {
    lines.push(
      args
        .map((arg) =>
          arg instanceof Error ? `${arg.name}: ${arg.message}` : String(arg)
        )
        .join(" ")
    );
  };
  return {
    lines,
    output: () => stripAnsi(lines.join("\n")),
    restore: () => {
      console.log = originalLog;
    },
  };
}

async function runCommand(
  command: {
    parseAsync(argv: string[]): Promise<unknown>;
    setOptionValue(name: string, value: unknown): unknown;
  },
  argv: string[]
) {
  const logs = captureConsoleLog();
  const originalExit = process.exit;
  const savedExitCode = process.exitCode;
  process.exitCode = undefined;
  let interceptedExit: number | undefined;
  const exitSignal = new Error("process.exit intercepted");

  process.exit = ((code?: number) => {
    interceptedExit = code ?? 0;
    throw exitSignal;
  }) as typeof process.exit;

  let unexpectedError: unknown;
  try {
    await command.parseAsync(argv);
  } catch (error) {
    if (error !== exitSignal) unexpectedError = error;
  } finally {
    process.exit = originalExit;
  }

  const finalExitCode = interceptedExit ?? process.exitCode;
  process.exitCode = savedExitCode;
  logs.restore();

  if (unexpectedError) throw unexpectedError;

  return {
    exitCode: finalExitCode,
    output: logs.output(),
  };
}

async function makeProject(t: TestContext, config?: object) {
  const cwd = await mkdtemp(path.join(tmpdir(), "rlz-lifecycle-project-"));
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

async function lifecycleCommandFixture(t: TestContext) {
  const repoRoot = await fixtureRepo(t);
  await writeLifecycleConfig(repoRoot, {
    "1.0.0": DEPRECATED_LIFECYCLE,
    "1.1.0": BLOCKED_LIFECYCLE,
  });
  const oldBundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const blockedBundle = await makeBundle(repoRoot, {
    version: "1.1.0",
    commit: COMMIT_A,
  });
  await writeFixtureRepo(repoRoot, { buttonSource: BUTTON_V2 });
  const latestBundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });

  const routes: Record<string, Route> = {
    [LATEST_ROUTE]: { body: latestBundle.latestJson },
    [LIFECYCLE_ROUTE]: { body: latestBundle.lifecycleJson },
  };
  registerBundle(
    routes,
    repoPath("/releases/download/v1.0.0"),
    oldBundle
  );
  registerBundle(
    routes,
    repoPath("/releases/download/v1.1.0"),
    blockedBundle
  );
  registerBundle(
    routes,
    repoPath("/releases/download/v1.2.0"),
    latestBundle
  );

  const mock = installMockFetch(routes);
  t.after(() => mock.restore());

  return { repoRoot, oldBundle, blockedBundle, latestBundle, routes, mock };
}

function assertBlockedOutput(output: string) {
  assert.match(output, /Registry version 1\.1\.0 is blocked\./);
  assert.match(output, /This version contains a critical security issue\./);
  assert.match(output, /Recommended version: 1\.2\.0/);
}

test("lifecycle schema accepts active, deprecated and blocked metadata", () => {
  assert.deepEqual(RegistryLifecycleSchema.parse({ status: "active" }), {
    status: "active",
  });
  assert.deepEqual(
    RegistryLifecycleSchema.parse(DEPRECATED_LIFECYCLE),
    DEPRECATED_LIFECYCLE
  );
  assert.deepEqual(
    RegistryLifecycleSchema.parse(BLOCKED_LIFECYCLE),
    BLOCKED_LIFECYCLE
  );
  assert.deepEqual(
    RegistryLifecycleSchema.parse({
      status: "deprecated",
      deprecatedAt: "2027-03-01T00:00:00+02:00",
    }),
    { status: "deprecated", deprecatedAt: "2027-03-01T00:00:00+02:00" }
  );
});

test("lifecycle schema rejects invalid status, dates, versions and extra metadata", () => {
  assert.equal(
    RegistryLifecycleSchema.safeParse({ status: "archived" }).success,
    false
  );
  assert.equal(RegistryLifecycleSchema.safeParse({}).success, false);

  const invalidDates = [
    "2027-03-01",
    "2027-13-01T00:00:00.000Z",
    "2027-02-30T00:00:00.000Z",
    "2027-03-01T24:00:00.000Z",
    "2027-03-01T00:00:00",
    "not-a-date",
  ];
  for (const date of invalidDates) {
    assert.equal(
      RegistryLifecycleSchema.safeParse({
        status: "deprecated",
        deprecatedAt: date,
      }).success,
      false,
      `deprecatedAt should reject ${date}`
    );
    assert.equal(
      RegistryLifecycleSchema.safeParse({
        status: "deprecated",
        sunsetAt: date,
      }).success,
      false,
      `sunsetAt should reject ${date}`
    );
    assert.equal(
      RegistryLifecycleSchema.safeParse({
        status: "blocked",
        blockedAt: date,
      }).success,
      false,
      `blockedAt should reject ${date}`
    );
  }

  for (const version of [
    "1.2",
    "v1.2.0",
    "latest",
    "^1.2.0",
    "1.2.3-beta.1",
  ]) {
    assert.equal(
      RegistryLifecycleSchema.safeParse({
        status: "deprecated",
        recommendedVersion: version,
      }).success,
      false,
      `recommendedVersion should reject ${version}`
    );
    assert.equal(
      RegistryLifecycleSchema.safeParse({
        status: "blocked",
        recommendedVersion: version,
      }).success,
      false,
      `blocked recommendedVersion should reject ${version}`
    );
  }

  assert.equal(
    RegistryLifecycleSchema.safeParse({
      status: "active",
      sunsetAt: "2027-06-01T00:00:00.000Z",
    }).success,
    false
  );
  assert.equal(
    RegistryLifecycleSchema.safeParse({
      status: "blocked",
      sunsetAt: "2027-06-01T00:00:00.000Z",
    }).success,
    false
  );
  assert.equal(
    RegistryLifecycleSchema.safeParse({
      status: "deprecated",
      message: "   ",
    }).success,
    false
  );
});

test("lifecycle overlay schema validates version keys and metadata", () => {
  const parsed = RegistryLifecycleOverlaySchema.parse({
    schemaVersion: 1,
    versions: { "1.0.0": BLOCKED_LIFECYCLE },
  });
  assert.deepEqual(parsed.versions["1.0.0"], BLOCKED_LIFECYCLE);

  assert.equal(
    RegistryLifecycleOverlaySchema.safeParse({
      schemaVersion: 1,
      versions: { "v1.0.0": BLOCKED_LIFECYCLE },
    }).success,
    false
  );
  assert.equal(
    RegistryLifecycleOverlaySchema.safeParse({
      schemaVersion: 1,
      versions: {
        "1.0.0": { status: "blocked", blockedAt: "invalid" },
      },
    }).success,
    false
  );
  assert.equal(
    RegistryLifecycleOverlaySchema.safeParse({
      schemaVersion: 2,
      versions: {},
    }).success,
    false
  );
});

test("legacy manifests without lifecycle metadata remain valid and resolve to active", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const rawManifest = JSON.parse(bundle.manifestJson) as Record<
    string,
    unknown
  >;
  delete rawManifest.lifecycle;

  const manifest = parseReleaseManifest(rawManifest, {
    manifestUrl: "https://example.test/v1.0.0/registry.json",
    expectedVersion: "1.0.0",
    expectedTag: "v1.0.0",
  });

  assert.equal(manifest.lifecycle, undefined);
  assert.deepEqual(
    resolveEffectiveRegistryLifecycle(manifest.lifecycle, undefined),
    { status: "active" }
  );
  assert.deepEqual(
    resolveEffectiveRegistryLifecycle(
      { status: "deprecated", recommendedVersion: "1.2.0" },
      { status: "blocked", message: "overlay wins" }
    ),
    { status: "blocked", message: "overlay wins" }
  );
});

test("malformed manifest lifecycle metadata is rejected instead of treated as active", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const baseManifest = JSON.parse(bundle.manifestJson) as Record<
    string,
    unknown
  >;

  const malformedCases: unknown[] = [
    null,
    {},
    { status: "unknown" },
    {
      status: "blocked",
      blockedAt: "2027-02-30T00:00:00.000Z",
      message: "invalid date must not bypass blocking",
    },
    {
      status: "deprecated",
      recommendedVersion: "latest",
    },
  ];

  for (const lifecycle of malformedCases) {
    const raw = { ...baseManifest, lifecycle };
    assert.throws(
      () =>
        parseReleaseManifest(raw, {
          manifestUrl: "https://example.test/v1.0.0/registry.json",
          expectedVersion: "1.0.0",
          expectedTag: "v1.0.0",
        }),
      /Invalid registry manifest/
    );
  }
});

test("release builder defaults new releases to active", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const first = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_A,
  });
  const second = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_A,
  });

  assert.deepEqual(first.manifest.lifecycle, ACTIVE_REGISTRY_LIFECYCLE);
  assert.equal(first.manifestJson, second.manifestJson);
  assert.equal(first.lifecycleJson, second.lifecycleJson);
  assert.deepEqual(
    JSON.parse(first.lifecycleJson),
    { schemaVersion: 1, versions: {} }
  );
});

test("release builder includes configured lifecycle metadata deterministically", async (t) => {
  const repoRoot = await fixtureRepo(t);
  await writeLifecycleConfig(repoRoot, {
    "1.2.0": DEPRECATED_LIFECYCLE,
    "1.0.0": BLOCKED_LIFECYCLE,
  });

  const first = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });
  const second = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_B,
  });

  assert.deepEqual(first.manifest.lifecycle, DEPRECATED_LIFECYCLE);
  assert.equal(first.manifestJson, second.manifestJson);
  assert.equal(first.lifecycleJson, second.lifecycleJson);
  assert.deepEqual(first.lifecycle, {
    schemaVersion: 1,
    versions: {
      "1.0.0": BLOCKED_LIFECYCLE,
      "1.2.0": DEPRECATED_LIFECYCLE,
    },
  });

  const overlay = RegistryLifecycleOverlaySchema.parse(
    JSON.parse(first.lifecycleJson)
  );
  assert.deepEqual(overlay.versions["1.0.0"], BLOCKED_LIFECYCLE);
  assert.deepEqual(overlay.versions["1.2.0"], DEPRECATED_LIFECYCLE);

  const unconfiguredVersion = await makeBundle(repoRoot, {
    version: "1.3.0",
    commit: COMMIT_B,
  });
  assert.deepEqual(
    unconfiguredVersion.manifest.lifecycle,
    ACTIVE_REGISTRY_LIFECYCLE
  );
  assert.deepEqual(
    unconfiguredVersion.lifecycle.versions["1.0.0"],
    BLOCKED_LIFECYCLE
  );
});

test("release builder writes deterministic lifecycle metadata and rejects invalid config", async (t) => {
  const repoRoot = await fixtureRepo(t);
  await writeLifecycleConfig(repoRoot, {
    "1.0.0": DEPRECATED_LIFECYCLE,
  });
  const overlay = await loadLifecycleOverlay(repoRoot);
  const firstJson = serializeLifecycleOverlay(overlay);
  const secondJson = serializeLifecycleOverlay(overlay);
  assert.equal(firstJson, secondJson);

  const bundle = await makeBundle(repoRoot, {
    version: "1.2.0",
    commit: COMMIT_A,
  });
  const outputDir = await mkdtemp(path.join(tmpdir(), "rlz-lifecycle-out-"));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  await writeReleaseBundle(bundle, outputDir);
  assert.equal(
    await readFile(path.join(outputDir, "lifecycle.json"), "utf8"),
    bundle.lifecycleJson
  );

  const invalidConfigs: Array<[string, unknown]> = [
    ["invalid status", { "1.2.0": { status: "retired" } }],
    [
      "invalid date",
      { "1.2.0": { status: "deprecated", sunsetAt: "2027-06-01" } },
    ],
    [
      "invalid recommended version",
      { "1.2.0": { status: "blocked", recommendedVersion: "next" } },
    ],
  ];

  for (const [label, versions] of invalidConfigs) {
    await writeLifecycleConfig(
      repoRoot,
      versions as Record<string, unknown>
    );
    await assert.rejects(
      generateReleaseBundle({
        repoRoot,
        version: "1.2.0",
        commit: COMMIT_A,
        minCliVersion: "1.1.0",
      }),
      /Invalid registry-lifecycle\.json/,
      label
    );
  }

  await writeFile(
    path.join(repoRoot, "registry-lifecycle.json"),
    "{not json"
  );
  await assert.rejects(
    generateReleaseBundle({
      repoRoot,
      version: "1.2.0",
      commit: COMMIT_A,
      minCliVersion: "1.1.0",
    }),
    /Invalid JSON in registry-lifecycle\.json/
  );
});

test("lifecycle overlay updates a legacy immutable manifest and warns once", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const routes: Record<string, Route> = {};
  registerLegacyBundle(routes, "/download/v1.0.0", bundle);
  routes["/lifecycle.json"] = {
    body: JSON.stringify({
      schemaVersion: 1,
      versions: { "1.0.0": DEPRECATED_LIFECYCLE },
    }),
  };
  const server = await startServer(t, routes);

  const logs = captureConsoleLog();
  let release: Awaited<ReturnType<typeof resolveRegistryRelease>>;
  try {
    release = await resolveRegistryRelease({
      version: "1.0.0",
      latestUrl: `${server.origin}/latest.json`,
      releaseBaseUrl: `${server.origin}/download`,
    });
  } finally {
    logs.restore();
  }

  const output = logs.output();
  assert.equal(release.lifecycle.status, "deprecated");
  assert.match(output, /Registry version 1\.0\.0 is deprecated\./);
  assert.match(
    output,
    /This registry version is no longer actively maintained\./
  );
  assert.match(output, /Recommended version: 1\.3\.0/);
  assert.match(output, /Support ends: June 1, 2027\./);
  assert.match(output, /You can continue using this version\./);
  assert.equal((output.match(/is deprecated/g) ?? []).length, 1);
  assert.ok(server.requests.every((request) => request !== "/latest.json"));
  assert.equal(
    server.requests.filter((request) => request === "/lifecycle.json").length,
    1
  );
});

test("lifecycle overlay blocks a legacy manifest even when the version is explicitly pinned", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const routes: Record<string, Route> = {};
  registerLegacyBundle(routes, "/download/v1.0.0", bundle);
  routes["/lifecycle.json"] = {
    body: JSON.stringify({
      schemaVersion: 1,
      versions: { "1.0.0": BLOCKED_LIFECYCLE },
    }),
  };
  const server = await startServer(t, routes);

  await assert.rejects(
    resolveRegistryRelease({
      version: "1.0.0",
      latestUrl: `${server.origin}/latest.json`,
      releaseBaseUrl: `${server.origin}/download`,
    }),
    (error: unknown) => {
      assert.ok(error instanceof RegistryBlockedError);
      assert.match(error.message, /Registry version 1\.0\.0 is blocked\./);
      assert.match(
        error.message,
        /This version contains a critical security issue\./
      );
      assert.match(error.message, /Recommended version: 1\.2\.0/);
      return true;
    }
  );
});

test("missing lifecycle overlay (404) keeps legacy manifests usable", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const routes: Record<string, Route> = {};
  registerLegacyBundle(routes, "/download/v1.0.0", bundle);
  const server = await startServer(t, routes);

  const logs = captureConsoleLog();
  let release: Awaited<ReturnType<typeof resolveRegistryRelease>>;
  try {
    release = await resolveRegistryRelease({
      version: "1.0.0",
      latestUrl: `${server.origin}/latest.json`,
      releaseBaseUrl: `${server.origin}/download`,
    });
  } finally {
    logs.restore();
  }

  assert.equal(release.lifecycle.status, "active");
  assert.doesNotMatch(logs.output(), /deprecated|blocked/i);
  assert.equal(
    server.requests.filter((request) => request === "/lifecycle.json").length,
    1
  );
});

test("malformed lifecycle overlay and lookup failures fail closed", async (t) => {
  const repoRoot = await fixtureRepo(t);
  const bundle = await makeBundle(repoRoot, {
    version: "1.0.0",
    commit: COMMIT_A,
  });
  const routes: Record<string, Route> = {};
  registerLegacyBundle(routes, "/download/v1.0.0", bundle);
  const server = await startServer(t, routes);

  const invalidOverlays: unknown[] = [
    { schemaVersion: 1, versions: { "1.0.0": { status: "retired" } } },
    {
      schemaVersion: 1,
      versions: {
        "1.0.0": { status: "blocked", blockedAt: "not-a-timestamp" },
      },
    },
    {
      schemaVersion: 1,
      versions: {
        "1.0.0": { status: "deprecated", recommendedVersion: "latest" },
      },
    },
    { schemaVersion: 2, versions: {} },
  ];

  for (const overlay of invalidOverlays) {
    routes["/lifecycle.json"] = { body: JSON.stringify(overlay) };
    await assert.rejects(
      resolveRegistryRelease({
        version: "1.0.0",
        latestUrl: `${server.origin}/latest.json`,
        releaseBaseUrl: `${server.origin}/download`,
      }),
      /Invalid registry lifecycle metadata/
    );
  }

  routes["/lifecycle.json"] = { status: 500, body: "unavailable" };
  await assert.rejects(
    resolveRegistryRelease({
      version: "1.0.0",
      latestUrl: `${server.origin}/latest.json`,
      releaseBaseUrl: `${server.origin}/download`,
    }),
    /HTTP 500/
  );

  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    if (url.endsWith("/lifecycle.json")) {
      throw new Error("socket hang up");
    }
    return fetch(input, init);
  }) as typeof fetch;

  await assert.rejects(
    resolveRegistryRelease({
      version: "1.0.0",
      latestUrl: `${server.origin}/latest.json`,
      releaseBaseUrl: `${server.origin}/download`,
      fetchImpl,
    }),
    /Network error while fetching .*lifecycle\.json: socket hang up/
  );
});

test("active registry releases work without lifecycle warnings", async (t) => {
  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));
  const { mock } = await lifecycleCommandFixture(t);
  const project = await makeProject(t);
  process.chdir(project);

  listCommand.setOptionValue("registryVersion", undefined);
  const result = await runCommand(listCommand, ["node", "rlz-ui"]);

  assert.equal(result.exitCode, undefined);
  assert.doesNotMatch(result.output, /deprecated|blocked/i);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.2.0/registry.json"),
  ]);
  assert.ok(mock.requests.includes(LATEST_ROUTE));
  assert.equal(
    mock.requests.filter((request) => request === LIFECYCLE_ROUTE).length,
    1
  );
});

test("deprecated explicitly pinned version warns once with all metadata and continues", async (t) => {
  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));
  const { mock } = await lifecycleCommandFixture(t);
  const project = await makeProject(t);
  process.chdir(project);

  listCommand.setOptionValue("registryVersion", undefined);
  const result = await runCommand(listCommand, [
    "node",
    "rlz-ui",
    "--registry-version",
    "1.0.0",
  ]);

  assert.equal(result.exitCode, undefined);
  assert.match(result.output, /Registry version 1\.0\.0 is deprecated\./);
  assert.match(
    result.output,
    /This registry version is no longer actively maintained\./
  );
  assert.match(result.output, /Recommended version: 1\.3\.0/);
  assert.match(result.output, /Support ends: June 1, 2027\./);
  assert.match(result.output, /You can continue using this version\./);
  assert.match(result.output, /Button/);
  assert.equal(
    (result.output.match(/is deprecated/g) ?? []).length,
    1
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);
  assert.ok(
    mock.requests.every((request) => !request.endsWith("/latest.json"))
  );
});

test("explicitly pinned deprecated version remains usable for add", async (t) => {
  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));
  const { mock } = await lifecycleCommandFixture(t);
  const project = await makeProject(t, installConfig());
  await createProjectPackages(project);
  process.chdir(project);

  addCommand.setOptionValue("registryVersion", undefined);
  addCommand.setOptionValue("overwrite", undefined);
  const result = await runCommand(addCommand, [
    "node",
    "rlz-ui",
    "button",
    "--registry-version",
    "1.0.0",
  ]);

  assert.equal(result.exitCode, undefined);
  assert.match(result.output, /Registry version 1\.0\.0 is deprecated\./);
  assert.equal(
    (result.output.match(/is deprecated/g) ?? []).length,
    1
  );
  const installed = await readFile(
    path.join(project, "src", "components", "ui", "button.tsx"),
    "utf8"
  );
  assert.match(installed, /button-v1/);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);
  assert.ok(
    assetRequests(mock.requests, "1.0.0").length >= 2,
    "add should download assets from the pinned deprecated release"
  );
});

test("environment-pinned deprecated version warns and uses the pinned release", async (t) => {
  const originalCwd = process.cwd();
  const originalEnvVersion = process.env.RLZ_REGISTRY_VERSION;
  t.after(() => {
    process.chdir(originalCwd);
    if (originalEnvVersion === undefined) {
      delete process.env.RLZ_REGISTRY_VERSION;
    } else {
      process.env.RLZ_REGISTRY_VERSION = originalEnvVersion;
    }
  });
  const { mock } = await lifecycleCommandFixture(t);
  const project = await makeProject(t);
  process.chdir(project);
  process.env.RLZ_REGISTRY_VERSION = "1.0.0";

  listCommand.setOptionValue("registryVersion", undefined);
  const result = await runCommand(listCommand, ["node", "rlz-ui"]);

  assert.equal(result.exitCode, undefined);
  assert.match(result.output, /Registry version 1\.0\.0 is deprecated\./);
  assert.equal(
    (result.output.match(/is deprecated/g) ?? []).length,
    1
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);
  assert.ok(
    mock.requests.every((request) => !request.endsWith("/latest.json"))
  );
});

test("project-config-pinned deprecated version warns and is not rewritten", async (t) => {
  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));
  const { mock } = await lifecycleCommandFixture(t);
  const project = await makeProject(t, installConfig("1.0.0"));
  const configPath = path.join(project, "rlz.config.json");
  const configBefore = await readFile(configPath, "utf8");
  process.chdir(project);

  listCommand.setOptionValue("registryVersion", undefined);
  const result = await runCommand(listCommand, ["node", "rlz-ui"]);

  assert.equal(result.exitCode, undefined);
  assert.match(result.output, /Registry version 1\.0\.0 is deprecated\./);
  assert.equal(
    (result.output.match(/is deprecated/g) ?? []).length,
    1
  );
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.0.0/registry.json"),
  ]);
  assert.ok(
    mock.requests.every((request) => !request.endsWith("/latest.json"))
  );
  assert.equal(await readFile(configPath, "utf8"), configBefore);
  assert.equal(readConfigRegistryVersion(project), "1.0.0");
});

test("all registry-consuming commands refuse blocked versions", async (t) => {
  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));
  const { mock } = await lifecycleCommandFixture(t);

  const listProject = await makeProject(t);
  process.chdir(listProject);
  mock.requests.length = 0;
  listCommand.setOptionValue("registryVersion", undefined);
  const listBlocked = await runCommand(listCommand, [
    "node",
    "rlz-ui",
    "--registry-version",
    "1.1.0",
  ]);
  assert.equal(listBlocked.exitCode, 1);
  assertBlockedOutput(listBlocked.output);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.1.0/registry.json"),
  ]);
  assert.equal(assetRequests(mock.requests, "1.1.0").length, 0);

  const originalEnvVersion = process.env.RLZ_REGISTRY_VERSION;
  try {
    process.env.RLZ_REGISTRY_VERSION = "1.1.0";
    mock.requests.length = 0;
    listCommand.setOptionValue("registryVersion", undefined);
    const envBlocked = await runCommand(listCommand, ["node", "rlz-ui"]);
    assert.equal(envBlocked.exitCode, 1);
    assertBlockedOutput(envBlocked.output);
    assert.deepEqual(manifestRequests(mock.requests), [
      repoPath("/releases/download/v1.1.0/registry.json"),
    ]);
    assert.ok(
      mock.requests.every((request) => !request.endsWith("/latest.json"))
    );
  } finally {
    if (originalEnvVersion === undefined) {
      delete process.env.RLZ_REGISTRY_VERSION;
    } else {
      process.env.RLZ_REGISTRY_VERSION = originalEnvVersion;
    }
  }

  const infoProject = await makeProject(t);
  process.chdir(infoProject);
  mock.requests.length = 0;
  infoCommand.setOptionValue("registryVersion", undefined);
  const infoBlocked = await runCommand(infoCommand, [
    "node",
    "rlz-ui",
    "button",
    "--registry-version",
    "1.1.0",
  ]);
  assert.equal(infoBlocked.exitCode, 1);
  assertBlockedOutput(infoBlocked.output);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.1.0/registry.json"),
  ]);
  assert.equal(assetRequests(mock.requests, "1.1.0").length, 0);

  const addProject = await makeProject(t, installConfig());
  await createProjectPackages(addProject);
  process.chdir(addProject);
  mock.requests.length = 0;
  addCommand.setOptionValue("registryVersion", undefined);
  addCommand.setOptionValue("overwrite", undefined);
  const addBlocked = await runCommand(addCommand, [
    "node",
    "rlz-ui",
    "button",
    "--registry-version",
    "1.1.0",
  ]);
  assert.equal(addBlocked.exitCode, 1);
  assertBlockedOutput(addBlocked.output);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.1.0/registry.json"),
  ]);
  assert.equal(assetRequests(mock.requests, "1.1.0").length, 0);
  await assert.rejects(
    readFile(
      path.join(addProject, "src", "components", "ui", "button.tsx"),
      "utf8"
    ),
    /ENOENT/
  );

  const initProject = await makeProject(t, installConfig("1.1.0"));
  await createProjectPackages(initProject);
  const initConfigPath = path.join(initProject, "rlz.config.json");
  const initConfigBefore = await readFile(initConfigPath, "utf8");
  process.chdir(initProject);
  mock.requests.length = 0;
  initCommand.setOptionValue("registryVersion", undefined);
  const initBlocked = await runCommand(initCommand, ["node", "rlz-ui"]);
  assert.equal(initBlocked.exitCode, 1);
  assertBlockedOutput(initBlocked.output);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.1.0/registry.json"),
  ]);
  assert.equal(assetRequests(mock.requests, "1.1.0").length, 0);
  assert.equal(await readFile(initConfigPath, "utf8"), initConfigBefore);
});

test("a blocked release pointed to by latest is refused", async (t) => {
  const originalCwd = process.cwd();
  t.after(() => process.chdir(originalCwd));
  const { mock, routes, blockedBundle } = await lifecycleCommandFixture(t);
  routes[LATEST_ROUTE] = { body: blockedBundle.latestJson };
  const project = await makeProject(t);
  process.chdir(project);

  listCommand.setOptionValue("registryVersion", undefined);
  const result = await runCommand(listCommand, ["node", "rlz-ui"]);

  assert.equal(result.exitCode, 1);
  assertBlockedOutput(result.output);
  assert.deepEqual(manifestRequests(mock.requests), [
    repoPath("/releases/download/v1.1.0/registry.json"),
  ]);
  assert.equal(assetRequests(mock.requests, "1.1.0").length, 0);
});
