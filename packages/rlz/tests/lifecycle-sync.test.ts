import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import {
  prepareLifecycleOverlay,
  syncLifecycleOverlay,
  type CommandRunner,
} from "../../../scripts/sync-lifecycle";
import {
  parseLifecycleOverlay,
  serializeLifecycleOverlay,
} from "../../registry/src/release-builder";

const SHA_1 = "1".repeat(40);
const SHA_2 = "2".repeat(40);
const SHA_3 = "3".repeat(40);

const ACTIVE_CONFIG = `${JSON.stringify(
  {
    schemaVersion: 1,
    versions: {
      "1.0.0": { status: "active" },
    },
  },
  null,
  2
)}\n`;

const BLOCKED_CONFIG = `${JSON.stringify(
  {
    schemaVersion: 1,
    versions: {
      "1.0.0": {
        status: "blocked",
        blockedAt: "2027-03-01T00:00:00.000Z",
        message: "Critical security issue.",
        recommendedVersion: "1.2.0",
      },
    },
  },
  null,
  2
)}\n`;

type UploadCall = {
  tag: string;
  path: string;
  contents: string;
  args: string[];
};

type RunnerState = {
  mainSha: string;
  configs: Record<string, string>;
  latestTag: string;
  uploads: UploadCall[];
  viewCalls: number;
  failView?: string;
  failUpload?: string;
  onUpload?: (state: RunnerState, uploadCount: number) => void;
};

function makeRunner(state: RunnerState): CommandRunner {
  return (command, args) => {
    if (command === "git") {
      if (args.includes("fetch")) return "";
      if (args.includes("rev-parse")) return `${state.mainSha}\n`;
      if (args.includes("show")) {
        const spec = args[args.length - 1] ?? "";
        const sha = spec.split(":")[0] ?? "";
        if (!(sha in state.configs)) {
          throw new Error(`fatal: path does not exist in ${sha}`);
        }
        return state.configs[sha]!;
      }
    }

    if (command === "gh" && args[0] === "release" && args[1] === "view") {
      state.viewCalls++;
      if (state.failView) throw new Error(state.failView);
      return `${state.latestTag}\n`;
    }

    if (command === "gh" && args[0] === "release" && args[1] === "upload") {
      if (state.failUpload) throw new Error(state.failUpload);
      const tag = args[2]!;
      const uploadPath = args[3]!;
      state.uploads.push({
        tag,
        path: uploadPath,
        contents: readFileSync(uploadPath, "utf8"),
        args: [...args],
      });
      state.onUpload?.(state, state.uploads.length);
      return "";
    }

    throw new Error(`Unexpected command: ${command} ${args.join(" ")}`);
  };
}

async function makeOutput(t: TestContext) {
  const directory = await mkdtemp(path.join(tmpdir(), "rlz-lifecycle-sync-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return {
    repoRoot: directory,
    output: path.join(directory, "lifecycle.json"),
  };
}

function expectedSerialized(raw: string) {
  return serializeLifecycleOverlay(parseLifecycleOverlay(raw));
}

test("prepare reads registry-lifecycle.json from main, not the checked-out workspace", async (t) => {
  const { repoRoot, output } = await makeOutput(t);
  await writeFile(
    path.join(repoRoot, "registry-lifecycle.json"),
    ACTIVE_CONFIG,
    "utf8"
  );

  const state: RunnerState = {
    mainSha: SHA_2,
    configs: { [SHA_2]: BLOCKED_CONFIG },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
  };
  const logs: string[] = [];
  const result = prepareLifecycleOverlay({
    repoRoot,
    output,
    run: makeRunner(state),
    log: (message) => logs.push(message),
  });

  assert.equal(result.mainSha, SHA_2);
  assert.equal(
    await readFile(output, "utf8"),
    expectedSerialized(BLOCKED_CONFIG)
  );
  assert.equal(state.uploads.length, 0);
  assert.equal(state.viewCalls, 0);
  assert.match(logs.join("\n"), /Prepared lifecycle\.json from main@2222222/);
});

test("sync reads main, targets the actual latest release and uploads with --clobber", async (t) => {
  const { repoRoot, output } = await makeOutput(t);
  const state: RunnerState = {
    mainSha: SHA_2,
    configs: { [SHA_2]: BLOCKED_CONFIG },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
  };
  const logs: string[] = [];
  const result = syncLifecycleOverlay({
    repoRoot,
    repo: "Rlzee/rlz-ui",
    output,
    run: makeRunner(state),
    log: (message) => logs.push(message),
  });

  assert.equal(result.mainSha, SHA_2);
  assert.equal(result.tag, "v1.2.0");
  assert.equal(
    await readFile(output, "utf8"),
    expectedSerialized(BLOCKED_CONFIG)
  );
  assert.equal(state.uploads.length, 1);
  const [upload] = state.uploads;
  assert.equal(upload!.tag, "v1.2.0");
  assert.equal(upload!.contents, expectedSerialized(BLOCKED_CONFIG));
  assert.ok(upload!.args.includes("--clobber"));
  assert.ok(upload!.args.includes("--repo"));
  assert.ok(upload!.args.includes("Rlzee/rlz-ui"));
  assert.ok(state.viewCalls >= 2, "latest release is verified after upload");
  assert.match(
    logs.join("\n"),
    /Synchronized lifecycle\.json to release v1\.2\.0 from main@2222222\./
  );
});

test("a newer main configuration cannot be overwritten by an older upload race", async (t) => {
  const { repoRoot, output } = await makeOutput(t);
  const state: RunnerState = {
    mainSha: SHA_1,
    configs: {
      [SHA_1]: ACTIVE_CONFIG,
      [SHA_2]: BLOCKED_CONFIG,
    },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
    onUpload: (current, uploadCount) => {
      if (uploadCount === 1) current.mainSha = SHA_2;
    },
  };
  const logs: string[] = [];

  const result = syncLifecycleOverlay({
    repoRoot,
    output,
    maxAttempts: 4,
    run: makeRunner(state),
    log: (message) => logs.push(message),
  });

  assert.equal(result.mainSha, SHA_2);
  assert.equal(state.uploads.length, 2);
  assert.equal(state.uploads[0]!.contents, expectedSerialized(ACTIVE_CONFIG));
  assert.equal(state.uploads[1]!.contents, expectedSerialized(BLOCKED_CONFIG));
  assert.equal(
    await readFile(output, "utf8"),
    expectedSerialized(BLOCKED_CONFIG)
  );
  assert.match(logs.join("\n"), /Lifecycle source or latest release changed/);
  assert.match(
    logs.join("\n"),
    /Synchronized lifecycle\.json to release v1\.2\.0 from main@2222222\./
  );
});

test("sync retries when a new release becomes latest during upload", async (t) => {
  const { repoRoot, output } = await makeOutput(t);
  const state: RunnerState = {
    mainSha: SHA_2,
    configs: { [SHA_2]: BLOCKED_CONFIG },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
    onUpload: (current) => {
      current.latestTag = "v1.3.0";
    },
  };
  const logs: string[] = [];

  const result = syncLifecycleOverlay({
    repoRoot,
    output,
    maxAttempts: 4,
    run: makeRunner(state),
    log: (message) => logs.push(message),
  });

  assert.equal(result.tag, "v1.3.0");
  assert.deepEqual(
    state.uploads.map((upload) => upload.tag),
    ["v1.2.0", "v1.3.0"]
  );
  assert.equal(
    await readFile(output, "utf8"),
    expectedSerialized(BLOCKED_CONFIG)
  );
  assert.match(
    logs.join("\n"),
    /Synchronized lifecycle\.json to release v1\.3\.0 from main@2222222\./
  );
});

test("sync fails clearly if main or the latest release keeps changing", async (t) => {
  const { repoRoot, output } = await makeOutput(t);
  const configs: Record<string, string> = {
    [SHA_1]: ACTIVE_CONFIG,
    [SHA_2]: BLOCKED_CONFIG,
    [SHA_3]: ACTIVE_CONFIG,
  };
  const state: RunnerState = {
    mainSha: SHA_1,
    configs,
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
    onUpload: (current, uploadCount) => {
      current.mainSha = uploadCount === 1 ? SHA_2 : SHA_3;
    },
  };

  assert.throws(
    () =>
      syncLifecycleOverlay({
        repoRoot,
        output,
        maxAttempts: 2,
        run: makeRunner(state),
        log: () => {},
      }),
    /Failed to synchronize lifecycle\.json after 2 attempts because main or the latest release kept changing\./
  );
  assert.equal(state.uploads.length, 2);
});

test("sync skips cleanly when no published GitHub Release exists", async (t) => {
  const { repoRoot, output } = await makeOutput(t);
  const state: RunnerState = {
    mainSha: SHA_2,
    configs: {},
    latestTag: "",
    uploads: [],
    viewCalls: 0,
    failView: "release not found",
  };
  const logs: string[] = [];

  const result = syncLifecycleOverlay({
    repoRoot,
    repo: "Rlzee/rlz-ui",
    output,
    run: makeRunner(state),
    log: (message) => logs.push(message),
  });

  assert.equal(result.skipped, true);
  assert.equal(result.mainSha, null);
  assert.equal(result.tag, null);
  assert.equal(result.output, null);
  assert.equal(state.uploads.length, 0);
  assert.equal(state.viewCalls, 1);
  assert.match(
    logs.join("\n"),
    /No published registry release found\. Lifecycle synchronization skipped\./
  );
  await assert.rejects(readFile(output, "utf8"), /ENOENT/);
});

test("sync fails clearly on GitHub errors and invalid release responses", async (t) => {
  const { repoRoot, output } = await makeOutput(t);

  for (const message of [
    "gh view failed",
    "HTTP 401: Bad credentials (https://api.github.com/graphql)",
    "HTTP 403: Resource not accessible by integration (https://api.github.com/graphql)",
    'Post "https://api.github.com/graphql": dial tcp: lookup api.github.com: no such host',
  ]) {
    const viewFailure: RunnerState = {
      mainSha: SHA_2,
      configs: { [SHA_2]: BLOCKED_CONFIG },
      latestTag: "v1.2.0",
      uploads: [],
      viewCalls: 0,
      failView: message,
    };
    assert.throws(
      () =>
        syncLifecycleOverlay({
          repoRoot,
          output,
          run: makeRunner(viewFailure),
          log: () => {},
        }),
      /Unable to resolve the actual latest published GitHub Release: /
    );
    assert.equal(viewFailure.uploads.length, 0);
  }

  const emptyTagResponse: RunnerState = {
    mainSha: SHA_2,
    configs: { [SHA_2]: BLOCKED_CONFIG },
    latestTag: "",
    uploads: [],
    viewCalls: 0,
  };
  assert.throws(
    () =>
      syncLifecycleOverlay({
        repoRoot,
        output,
        run: makeRunner(emptyTagResponse),
        log: () => {},
      }),
    /Unable to resolve the actual latest published GitHub Release: gh returned an empty tag name\./
  );
  assert.equal(emptyTagResponse.uploads.length, 0);
  await assert.rejects(readFile(output, "utf8"), /ENOENT/);

  const uploadFailure: RunnerState = {
    mainSha: SHA_2,
    configs: { [SHA_2]: BLOCKED_CONFIG },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
    failUpload: "upload rejected",
  };
  assert.throws(
    () =>
      syncLifecycleOverlay({
        repoRoot,
        output,
        run: makeRunner(uploadFailure),
        log: () => {},
      }),
    /Failed to upload lifecycle\.json to release v1\.2\.0: .*upload rejected/
  );
});

test("sync and prepare reject malformed source-controlled lifecycle metadata", async (t) => {
  const { repoRoot, output } = await makeOutput(t);

  const invalidJson: RunnerState = {
    mainSha: SHA_2,
    configs: { [SHA_2]: "{not json" },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
  };
  assert.throws(
    () =>
      syncLifecycleOverlay({
        repoRoot,
        output,
        run: makeRunner(invalidJson),
        log: () => {},
      }),
    /Invalid JSON in registry-lifecycle\.json from main \(2222222\):/
  );

  const invalidSchema: RunnerState = {
    mainSha: SHA_2,
    configs: {
      [SHA_2]: JSON.stringify({
        schemaVersion: 1,
        versions: {
          "1.0.0": {
            status: "blocked",
            blockedAt: "2027-02-30T00:00:00.000Z",
          },
        },
      }),
    },
    latestTag: "v1.2.0",
    uploads: [],
    viewCalls: 0,
  };
  assert.throws(
    () =>
      prepareLifecycleOverlay({
        repoRoot,
        output,
        run: makeRunner(invalidSchema),
        log: () => {},
      }),
    /Invalid registry-lifecycle\.json from main \(2222222\):/
  );
  assert.equal(invalidSchema.uploads.length, 0);
});

test("release and lifecycle workflows share concurrency and synchronize from main", async () => {
  const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
  const releaseWorkflow = await readFile(
    path.join(repoRoot, ".github", "workflows", "release.yml"),
    "utf8"
  );
  const lifecycleWorkflow = await readFile(
    path.join(repoRoot, ".github", "workflows", "lifecycle.yml"),
    "utf8"
  );

  for (const workflow of [releaseWorkflow, lifecycleWorkflow]) {
    assert.match(workflow, /group: registry-distribution/);
    assert.match(workflow, /cancel-in-progress: false/);
    assert.match(
      workflow,
      /scripts\/sync-lifecycle\.ts sync[\s\S]*--repo "\$GITHUB_REPOSITORY"[\s\S]*--max-attempts 8/
    );
    assert.doesNotMatch(workflow, /\b(?:npm|pnpm)\s+publish\b/);
  }

  assert.match(releaseWorkflow, /scripts\/sync-lifecycle\.ts prepare/);
  assert.ok(
    releaseWorkflow.indexOf("scripts/sync-lifecycle.ts prepare") <
      releaseWorkflow.indexOf('gh release create "$TAG"'),
    "release bundle must receive the main lifecycle overlay before draft publication"
  );
  assert.ok(
    releaseWorkflow.indexOf("gh release edit") <
      releaseWorkflow.indexOf("scripts/sync-lifecycle.ts sync"),
    "release must be published as latest before post-publish lifecycle sync"
  );
});
