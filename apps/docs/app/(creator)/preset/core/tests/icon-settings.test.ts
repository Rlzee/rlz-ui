import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import { RegistryPresetSchema } from "@rlzee/registry";
import {
  iconLibraryWarningsAtom,
  presetBuilderAtom,
  resetComponentEditsAtom,
  resetPresetAtom,
  resetSectionAtom,
  setIconOverrideAtom,
  switchIconLibraryAtom,
} from "@creator/core/state/preset-builder";
import {
  componentIcons,
  iconConfigFromPreset,
  iconLibraryOf,
  resolveComponentIcon,
} from "@creator/core/lib/icon-settings";
import {
  creatorDraftContentAtom,
  restoreCreatorDraftAtom,
} from "@creator/features/draft/state/creator-draft";
import {
  readLocalDraft,
  writeLocalDraft,
  type CreatorDraft,
  type DraftStorage,
} from "@creator/features/draft/lib/creator-draft";

function memoryStorage(): DraftStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

function freshStore() {
  const store = createStore();
  store.set(resetPresetAtom);
  return store;
}

test("icon overrides live in the preset, validate and resolve against the selected library", () => {
  const store = freshStore();
  assert.equal(iconLibraryOf(store.get(presetBuilderAtom)), "lucide");
  assert.deepEqual(iconConfigFromPreset(store.get(presetBuilderAtom)), {
    library: "lucide",
  });

  store.set(setIconOverrideAtom, "x-close", "close", { lucide: "Heart" });
  const preset = store.get(presetBuilderAtom);
  assert.equal(RegistryPresetSchema.safeParse(preset).success, true);
  assert.deepEqual(iconConfigFromPreset(preset), {
    library: "lucide",
    overrides: { "x-close": { close: { lucide: "Heart" } } },
  });
  assert.deepEqual(
    resolveComponentIcon(preset, "x-close", componentIcons("x-close")[0]!),
    { exportName: "Heart", source: "override", overridden: true }
  );

  // Choosing the library default again removes the override entirely.
  store.set(setIconOverrideAtom, "x-close", "close", {
    lucide: "X",
    tabler: "IconX",
  });
  assert.deepEqual(iconConfigFromPreset(store.get(presetBuilderAtom)), {
    library: "lucide",
  });
});

test("switching library converts overrides and preserves verified equivalents", () => {
  const store = freshStore();
  store.set(setIconOverrideAtom, "button", "loader-circle", {
    lucide: "Heart",
  });
  store.set(switchIconLibraryAtom, "tabler");
  const preset = store.get(presetBuilderAtom);
  assert.equal(preset.recommendations?.icons?.library, "tabler");
  assert.deepEqual(preset.recommendations?.icons?.overrides, {
    button: {
      "loader-circle": { lucide: "Heart", tabler: "IconHeart" },
    },
  });
  assert.deepEqual(store.get(iconLibraryWarningsAtom), []);
});

test("an override without a target equivalent warns and stays intact", () => {
  const store = freshStore();
  store.set(setIconOverrideAtom, "button", "loader-circle", {
    lucide: "Accessibility",
  });
  store.set(switchIconLibraryAtom, "tabler");
  const preset = store.get(presetBuilderAtom);
  assert.equal(preset.recommendations?.icons?.library, "tabler");
  assert.deepEqual(preset.recommendations?.icons?.overrides, {
    button: {
      "loader-circle": { lucide: "Accessibility" },
    },
  });
  const warnings = store.get(iconLibraryWarningsAtom);
  assert.equal(warnings.length, 1);
  assert.match(
    warnings[0]!,
    /button: override for icon "loader-circle" has no verified "tabler" equivalent; keeping the original override\./
  );
  assert.equal(
    resolveComponentIcon(preset, "button", componentIcons("button")[0]!).source,
    "missing"
  );

  // Editing the override clears the stale switch warning.
  store.set(setIconOverrideAtom, "button", "loader-circle", {
    lucide: "Accessibility",
    tabler: "IconHeart",
  });
  assert.deepEqual(store.get(iconLibraryWarningsAtom), []);
  assert.equal(
    resolveComponentIcon(
      store.get(presetBuilderAtom),
      "button",
      componentIcons("button")[0]!
    ).exportName,
    "IconHeart"
  );

  // Resetting the override falls back to the converted library default.
  store.set(setIconOverrideAtom, "button", "loader-circle", undefined);
  assert.deepEqual(iconConfigFromPreset(store.get(presetBuilderAtom)), {
    library: "tabler",
  });
});

test("component, section and full resets clear only the overrides they own", () => {
  const store = freshStore();
  store.set(setIconOverrideAtom, "button", "loader-circle", {
    lucide: "Heart",
  });
  store.set(setIconOverrideAtom, "x-close", "close", {
    lucide: "Heart",
  });

  store.set(resetComponentEditsAtom, "button");
  assert.deepEqual(
    store.get(presetBuilderAtom).recommendations?.icons?.overrides,
    { "x-close": { close: { lucide: "Heart" } } }
  );

  store.set(switchIconLibraryAtom, "tabler");
  store.set(resetSectionAtom, "recommendations");
  const preset = store.get(presetBuilderAtom);
  assert.equal(preset.recommendations?.icons?.library, "lucide");
  assert.equal(preset.recommendations?.icons?.overrides, undefined);
});

test("draft persistence round-trips the selected library and icon overrides", () => {
  const store = freshStore();
  store.set(setIconOverrideAtom, "x-close", "close", { lucide: "Heart" });
  const content = store.get(creatorDraftContentAtom);
  const emptyStore = freshStore();
  const draft: CreatorDraft = {
    ...structuredClone(content),
    version: 1,
    createdAt: 1,
    updatedAt: 2,
  };
  const storage = memoryStorage();
  const raw = writeLocalDraft(storage, draft, null);
  const read = readLocalDraft(storage, emptyStore.get(creatorDraftContentAtom));
  assert.equal(read.raw, raw);
  assert.deepEqual(
    read.draft?.preset.recommendations?.icons,
    content.preset.recommendations?.icons
  );

  const restored = freshStore();
  restored.set(restoreCreatorDraftAtom, read.draft!);
  assert.deepEqual(
    iconConfigFromPreset(restored.get(presetBuilderAtom)),
    iconConfigFromPreset(store.get(presetBuilderAtom))
  );
});
