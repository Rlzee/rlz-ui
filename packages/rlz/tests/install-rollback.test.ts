import assert from "node:assert/strict";
import fs from "fs-extra";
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
import { test, type TestContext } from "node:test";
import type {
  Registry,
  RegistryItem,
  RegistryPreset,
} from "@rlzee/registry";
import type { rlzConfig } from "../src/config/types";
import {
  installItem,
  type InstallItemOperations,
} from "../src/utils/install-item";

const FRESH_CARD = [
  'const marker = "fresh-card";',
  "export function Card() {",
  '  return <div data-slot="card">{marker}</div>;',
  "}",
  "",
].join("\n");

const config: rlzConfig = {
  framework: "next",
  dirs: { root: "src" },
  css: "src/app/globals.css",
  aliases: { components: "@/components", hooks: "@/hooks", lib: "@/lib" },
  icons: "lucide",
};

const registry: Registry = {
  schemaVersion: 1,
  presets: {},
  items: {
    card: {
      id: "card",
      name: "Card",
      type: "component",
      version: "1.0.0",
      path: "components/ui/card.tsx",
      registryDependencies: ["first", "second"],
    },
    first: {
      id: "first",
      name: "First",
      type: "hook",
      version: "1.0.0",
      path: "hooks/first.ts",
    },
    second: {
      id: "second",
      name: "Second",
      type: "hook",
      version: "1.0.0",
      path: "hooks/second.ts",
    },
  },
};

const preset: RegistryPreset = {
  id: "fixture",
  name: "Fixture",
  type: "preset",
  version: "1.0.0",
  path: "preset.json",
  base: {
    typography: { letterSpacing: 0 },
    layout: { radius: 0.5 },
  },
  colors: [],
};

async function fixture(t: TestContext, { existingCard = false } = {}) {
  const cwd = await mkdtemp(path.join(tmpdir(), "rlz-rollback-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const dirs = {
    components: path.join(cwd, "components"),
    hooks: path.join(cwd, "hooks"),
  };
  const card = path.join(dirs.components, "ui", "card.tsx");
  const first = path.join(dirs.hooks, "first.ts");
  const second = path.join(dirs.hooks, "second.ts");
  await mkdir(path.dirname(card), { recursive: true });
  await mkdir(path.dirname(first), { recursive: true });
  if (existingCard) {
    await writeFile(card, "// original card");
  }

  const options = {
    item: registry.items.card!,
    registry,
    dirs,
    cwd,
    config,
    preset,
  };

  return { cwd, dirs, card, first, second, options };
}

function freshDownload() {
  return async (url: string, destination: string) => {
    if (url.endsWith("card.tsx")) {
      await writeFile(destination, FRESH_CARD);
      return;
    }
    if (url.endsWith("first.ts")) {
      await writeFile(destination, "// fresh first");
      return;
    }
    if (url.endsWith("second.ts")) {
      await writeFile(destination, "// fresh second");
      return;
    }
    throw new Error(`Unexpected download: ${url}`);
  };
}

async function findStagingEntries(root: string): Promise<string[]> {
  const found: string[] = [];
  async function walk(dir: string) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const entryPath = path.join(dir, entry.name);
      if (entry.name.startsWith(".rlz-")) found.push(entryPath);
      if (entry.isDirectory()) await walk(entryPath);
    }
  }
  await walk(root);
  return found;
}

test("preparation failure cleans staging and does not run dependency installation", async (t) => {
  const { cwd, card, first, second, options } = await fixture(t, {
    existingCard: true,
  });
  let installCalled = false;

  await assert.rejects(
    installItem(
      {
        ...options,
        extraDependencies: ["lucide-react"],
        async confirmOverwrite() {
          return true;
        },
      },
      async (url, destination) => {
        if (url.endsWith("card.tsx")) {
          await writeFile(destination, FRESH_CARD);
          return;
        }
        if (url.endsWith("first.ts")) {
          await writeFile(destination, "// partial first");
          return;
        }
        throw new Error("download failed during preparation");
      },
      {
        installDependencies: async () => {
          installCalled = true;
        },
      }
    ),
    /download failed during preparation/
  );

  assert.equal(installCalled, false, "npm install must run after preparation");
  assert.equal(await readFile(card, "utf8"), "// original card");
  await assert.rejects(readFile(first), /ENOENT/);
  await assert.rejects(readFile(second), /ENOENT/);
  assert.deepEqual(await findStagingEntries(cwd), []);
});

test("failure replacing the second file removes already installed new files", async (t) => {
  const { cwd, first, second, card, options } = await fixture(t);
  let renameCalls = 0;

  const operations: InstallItemOperations = {
    async rename(from, to) {
      renameCalls++;
      if (
        path.basename(from) === path.basename(to) &&
        to.endsWith("second.ts")
      ) {
        throw new Error("simulated rename failure on second");
      }
      return fs.rename(from, to);
    },
  };

  await assert.rejects(
    installItem(options, freshDownload(), operations),
    /simulated rename failure on second/
  );
  assert.ok(renameCalls >= 2);
  await assert.rejects(readFile(first), /ENOENT/);
  await assert.rejects(readFile(second), /ENOENT/);
  await assert.rejects(readFile(card), /ENOENT/);
  assert.deepEqual(await findStagingEntries(cwd), []);
});

test("failure replacing the third file restores the existing file and removes new files", async (t) => {
  const { cwd, card, first, second, options } = await fixture(t, {
    existingCard: true,
  });

  const operations: InstallItemOperations = {
    async rename(from, to) {
      if (
        path.basename(from) === path.basename(to) &&
        to.endsWith("card.tsx")
      ) {
        throw new Error("simulated rename failure on card");
      }
      return fs.rename(from, to);
    },
  };

  await assert.rejects(
    installItem(
      {
        ...options,
        async confirmOverwrite() {
          return true;
        },
      },
      freshDownload(),
      operations
    ),
    /simulated rename failure on card/
  );

  assert.equal(await readFile(card, "utf8"), "// original card");
  await assert.rejects(readFile(first), /ENOENT/);
  await assert.rejects(readFile(second), /ENOENT/);
  assert.deepEqual(await findStagingEntries(cwd), []);
});

test("dependency installation failure restores manifests and writes no component files", async (t) => {
  const { cwd, card, first, second, options } = await fixture(t);
  const packageJsonPath = path.join(cwd, "package.json");
  const originalManifest = JSON.stringify(
    {
      name: "rollback-project",
      dependencies: { react: "^19.0.0" },
    },
    null,
    2
  );
  await writeFile(packageJsonPath, originalManifest);

  let receivedDependencies: string[] | undefined;
  const itemsWithDependencies: Registry = {
    ...registry,
    items: {
      ...registry.items,
      card: {
        ...(registry.items.card as RegistryItem),
        dependencies: ["new-dependency"],
      },
    },
  };

  await assert.rejects(
    installItem(
      {
        ...options,
        registry: itemsWithDependencies,
        item: itemsWithDependencies.items.card!,
        extraDependencies: ["lucide-react"],
      },
      freshDownload(),
      {
        async installDependencies(deps) {
          receivedDependencies = deps;
          await writeJsonWithExtraDependency(packageJsonPath);
          throw new Error("simulated npm failure");
        },
      }
    ),
    /Dependency installation failed.*simulated npm failure/
  );

  assert.deepEqual(receivedDependencies, ["new-dependency", "lucide-react"]);
  assert.equal(await readFile(packageJsonPath, "utf8"), originalManifest);
  assert.match(await readFile(packageJsonPath, "utf8"), /"react"/);
  assert.doesNotMatch(await readFile(packageJsonPath, "utf8"), /new-dependency/);
  await assert.rejects(readFile(card), /ENOENT/);
  await assert.rejects(readFile(first), /ENOENT/);
  await assert.rejects(readFile(second), /ENOENT/);
  assert.deepEqual(await findStagingEntries(cwd), []);
});

async function writeJsonWithExtraDependency(packageJsonPath: string) {
  const manifest = JSON.parse(await readFile(packageJsonPath, "utf8"));
  manifest.dependencies["new-dependency"] = "1.0.0";
  await writeFile(packageJsonPath, JSON.stringify(manifest, null, 2));
}
