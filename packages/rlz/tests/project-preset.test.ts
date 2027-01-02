import assert from "node:assert/strict";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Registry, RegistryPreset } from "@rlzee/registry";
import { presetConfigSchema } from "../src/config/schemas";
import { pinProjectPreset, resolveProjectPreset } from "../src/presets/project";

const preset: RegistryPreset = {
  type: "preset",
  id: "fixture",
  name: "Fixture",
  path: "styles/presets.ts",
  version: "1.0.0",
  base: {
    typography: { letterSpacing: 0 },
    layout: { radius: 0.5 },
  },
  colors: [],
  components: { button: { partClasses: { Root: "rounded-full" } } },
};

const emptyRegistry: Registry = { schemaVersion: 1, items: {}, presets: {} };

test("local presets read their source file directly and reflect edits", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "rlz-preset-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const local = {
    id: preset.id,
    name: preset.name,
    source: "path",
    path: "export.json",
  } as const;
  const remote = {
    id: preset.id,
    name: preset.name,
    source: "registry",
  } as const;
  const registry = { ...emptyRegistry, presets: { "public-slug": preset } };
  await writeFile(join(directory, local.path), JSON.stringify(preset));

  assert.deepEqual(
    await resolveProjectPreset(directory, local, registry),
    preset
  );
  await assert.rejects(
    resolveProjectPreset(directory, remote, registry),
    /Registry presets are not available yet/
  );

  const updated = {
    ...preset,
    components: { button: { partClasses: { Root: "rounded-lg" } } },
  };
  await writeFile(join(directory, local.path), JSON.stringify(updated));
  assert.deepEqual(
    await resolveProjectPreset(directory, local, emptyRegistry),
    updated
  );
  assert.equal(
    await resolveProjectPreset(directory, undefined, emptyRegistry),
    undefined
  );
  await writeFile(join(directory, local.path), "{}");
  await assert.rejects(
    resolveProjectPreset(directory, local, registry),
    /Cannot read preset/
  );
});

test("explicit snapshots keep priority over local sources and remain reusable", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "rlz-snapshot-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const local = {
    id: preset.id,
    name: preset.name,
    source: "path",
    path: "export.json",
  } as const;
  const remote = {
    id: preset.id,
    name: preset.name,
    source: "registry",
  } as const;
  await writeFile(join(directory, local.path), JSON.stringify(preset));

  const pinnedLocal = await pinProjectPreset(directory, local, preset);
  const pinnedRemote = await pinProjectPreset(directory, remote, preset);
  assert.ok(pinnedLocal.snapshot);
  assert.equal(pinnedLocal.snapshot, pinnedRemote.snapshot);
  assert.match(pinnedLocal.snapshot, /^\.rlz\/presets\/[a-f0-9]{64}\.json$/);
  assert.deepEqual(
    JSON.parse(
      await readFile(join(directory, pinnedLocal.snapshot), "utf8")
    ),
    preset
  );

  // Pinning the same preset again reuses the existing snapshot.
  assert.deepEqual(
    await pinProjectPreset(directory, local, preset),
    pinnedLocal
  );

  await writeFile(join(directory, local.path), "{}");
  assert.deepEqual(
    await resolveProjectPreset(directory, pinnedLocal, emptyRegistry),
    preset
  );
  assert.deepEqual(
    await resolveProjectPreset(directory, pinnedRemote, emptyRegistry),
    preset
  );

  await writeFile(join(directory, pinnedLocal.snapshot), "corrupted");
  await assert.rejects(
    pinProjectPreset(directory, local, preset),
    /already exists with different contents/
  );
});

test("preset configuration accepts local sources with or without an explicit snapshot", () => {
  const local = {
    id: preset.id,
    name: preset.name,
    source: "path",
    path: "export.json",
  } as const;
  const snapshot = {
    ...local,
    snapshot: ".rlz/presets/legacy.json",
  };
  const remote = {
    id: preset.id,
    name: preset.name,
    source: "registry",
    snapshot: ".rlz/presets/legacy.json",
  } as const;

  assert.deepEqual(presetConfigSchema.parse(local), local);
  assert.deepEqual(presetConfigSchema.parse(snapshot), snapshot);
  assert.deepEqual(presetConfigSchema.parse(remote), remote);
});

test("pinning a preset writes the snapshot file under .rlz/presets", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "rlz-pin-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const config = {
    id: preset.id,
    name: preset.name,
    source: "path",
    path: "export.json",
  } as const;

  const pinned = await pinProjectPreset(directory, config, preset);
  assert.ok(pinned.snapshot);
  await access(join(directory, pinned.snapshot));
  assert.equal(
    await readFile(join(directory, pinned.snapshot), "utf8"),
    `${JSON.stringify(preset, null, 2)}\n`
  );
});
