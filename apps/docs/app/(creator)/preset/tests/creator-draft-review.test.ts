import assert from "node:assert/strict";
import { test } from "node:test";
import { createStore } from "jotai";
import {
  CREATOR_DRAFT_KEY,
  draftFingerprint,
  readLocalDraft,
  writeLocalDraft,
  type CreatorDraft,
  type DraftStorage,
} from "@creator/features/draft/lib/creator-draft";
import { creatorDiffSections } from "@creator/features/history/lib/creator-diff";
import { creatorDraftContentAtom, restoreCreatorDraftAtom } from "@creator/features/draft/state/creator-draft";
import { creatorDraftSnapshotAtom } from "@creator/features/draft/state/creator-draft-snapshot";
import { creatorDiffBaselineAtom, creatorDiffBaselineOriginAtom } from "@creator/features/history/state/creator-diff";
import {
  HISTORY_LIMIT,
  canRedoCreatorAtom,
  creatorHistoryEntriesAtom,
  creatorHistoryIncompleteAtom,
  recordCreatorHistoryAtom,
  resumeCreatorHistoryAtom,
  startCreatorHistoryAtom,
  undoCreatorAtom,
  redoCreatorAtom,
  restoreCreatorHistoryEntryAtom,
} from "@creator/features/history/state/creator-history";
import { presetBuilderAtom, resetPresetAtom } from "@creator/core/state/preset-builder";

function fixture() {
  const store = createStore();
  store.set(resetPresetAtom);
  const baseline = store.get(creatorDraftContentAtom);
  store.set(startCreatorHistoryAtom, 1000);
  let now = 1000;
  store.sub(creatorDraftContentAtom, () => store.set(recordCreatorHistoryAtom, now += 1000));
  const rename = (name: string) =>
    store.set(presetBuilderAtom, (preset) => ({ ...preset, name }));
  const draft = (): CreatorDraft => ({
    ...store.get(creatorDraftSnapshotAtom),
    version: 1,
    createdAt: 1000,
    updatedAt: now,
  });
  return { store, baseline, rename, draft };
}

function memoryStorage() {
  const values = new Map<string, string>();
  const storage: DraftStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: (key) => { values.delete(key); },
  };
  return storage;
}

function resume(draft: CreatorDraft) {
  const store = createStore();
  store.set(resetPresetAtom);
  const empty = store.get(creatorDraftContentAtom);
  store.set(restoreCreatorDraftAtom, draft);
  store.set(resumeCreatorHistoryAtom, draft, empty);
  return { store, empty };
}

test("a restoration survives reload as a named step that can still be undone", () => {
  const { store, baseline, rename, draft } = fixture();
  rename("First");
  const targetId = store.get(creatorHistoryEntriesAtom)[0]!.id;
  rename("Second");
  assert.equal(store.set(restoreCreatorHistoryEntryAtom, targetId, 4000), true);
  const storage = memoryStorage();
  writeLocalDraft(storage, draft(), null);
  const parsed = readLocalDraft(storage, baseline).draft!;
  const { store: restored } = resume(parsed);
  assert.equal(restored.get(creatorHistoryIncompleteAtom), false);
  assert.equal(restored.get(creatorHistoryEntriesAtom)[0]?.kind, "restore");
  assert.equal(restored.get(presetBuilderAtom).name, "First");
  assert.deepEqual(restored.get(creatorDiffBaselineAtom), baseline);
  restored.set(undoCreatorAtom);
  assert.equal(restored.get(presetBuilderAtom).name, "Second");
  restored.set(redoCreatorAtom);
  assert.equal(restored.get(presetBuilderAtom).name, "First");
});

test("saving and resuming restores the original Diff, action metadata and undo/redo cursor", () => {
  const { store, baseline, rename, draft } = fixture();
  rename("First");
  rename("Second");
  store.set(undoCreatorAtom);
  const metadata = store.get(creatorHistoryEntriesAtom);
  const storage = memoryStorage();
  writeLocalDraft(storage, draft(), null);
  const parsed = readLocalDraft(storage, baseline).draft!;
  const { store: restored } = resume(parsed);
  assert.deepEqual(restored.get(creatorDraftContentAtom), store.get(creatorDraftContentAtom));
  assert.deepEqual(restored.get(creatorDiffBaselineAtom), baseline);
  assert.deepEqual(restored.get(creatorHistoryEntriesAtom), metadata);
  assert.equal(restored.get(canRedoCreatorAtom), true);
  assert.equal(restored.get(creatorHistoryIncompleteAtom), false);
  assert.equal(creatorDiffSections(restored.get(creatorDiffBaselineAtom)!, restored.get(creatorDraftContentAtom)).length, 1);
  restored.set(redoCreatorAtom);
  assert.equal(restored.get(presetBuilderAtom).name, "Second");
  restored.set(undoCreatorAtom);
  assert.equal(restored.get(presetBuilderAtom).name, "First");
});

test("the original comparison remains independent of a truncated undo history after resume", () => {
  const { baseline, rename, draft } = fixture();
  for (let index = 0; index < HISTORY_LIMIT + 10; index++) rename(`Theme ${index}`);
  const storage = memoryStorage();
  writeLocalDraft(storage, draft(), null);
  const { store } = resume(readLocalDraft(storage, baseline).draft!);
  assert.deepEqual(store.get(creatorDiffBaselineAtom), baseline);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, HISTORY_LIMIT + 1);
  assert.equal(store.get(presetBuilderAtom).name, `Theme ${HISTORY_LIMIT + 9}`);
});

test("an edit after resume starts a new step and discards only the redo branch", () => {
  const { rename, draft, store } = fixture();
  rename("First");
  rename("Second");
  store.set(undoCreatorAtom);
  const { store: restored } = resume(draft());
  restored.sub(creatorDraftContentAtom, () => restored.set(recordCreatorHistoryAtom, 3001));
  restored.set(presetBuilderAtom, (preset) => ({ ...preset, name: "New branch" }));
  const entries = restored.get(creatorHistoryEntriesAtom);
  assert.equal(entries[0]?.title, "Preset renamed");
  assert.equal(entries[0]?.detail, "First → New branch");
  assert.equal(entries.some((entry) => entry.status === "undone"), false);
  assert.equal(restored.get(canRedoCreatorAtom), false);
  restored.set(undoCreatorAtom);
  assert.equal(restored.get(presetBuilderAtom).name, "First");
});

test("old drafts retain their design, use an explicit default comparison and gain new history", () => {
  const { draft, rename } = fixture();
  rename("Legacy theme");
  const { review: _review, ...oldDraft } = draft();
  const { store, empty } = resume(oldDraft);
  assert.equal(store.get(presetBuilderAtom).name, "Legacy theme");
  assert.equal(store.get(creatorDiffBaselineOriginAtom), "default");
  assert.deepEqual(store.get(creatorDiffBaselineAtom), empty);
  assert.equal(store.get(creatorHistoryIncompleteAtom), true);
  assert.equal(store.get(creatorHistoryEntriesAtom).length, 1);
  assert.equal(store.get(creatorHistoryEntriesAtom)[0]?.title, "Saved draft resumed");
  assert.equal(creatorDiffSections(empty, store.get(creatorDraftContentAtom)).length, 1);
  store.sub(creatorDraftContentAtom, () => store.set(recordCreatorHistoryAtom, 4000));
  store.set(presetBuilderAtom, (preset) => ({ ...preset, name: "Legacy continued" }));
  const saved: CreatorDraft = { ...store.get(creatorDraftSnapshotAtom), version: 1, createdAt: 1000, updatedAt: 4000 };
  const storage = memoryStorage();
  writeLocalDraft(storage, saved, null);
  const next = resume(readLocalDraft(storage, empty).draft!).store;
  assert.equal(next.get(creatorHistoryEntriesAtom).length, 2);
  assert.equal(next.get(creatorDiffBaselineOriginAtom), "default");
  assert.equal(next.get(presetBuilderAtom).name, "Legacy continued");
});

test("damaged, oversized or inconsistent history never invalidates the saved current design", () => {
  const { draft, rename, baseline } = fixture();
  rename("Keep my design");
  for (const damage of [
    (value: CreatorDraft) => { value.review!.history!.present.content.preset.name = "Wrong cursor"; },
    (value: CreatorDraft) => { value.review!.history!.present.id = value.review!.history!.past[0]!.id; },
    (value: CreatorDraft) => { value.review!.history!.past = Array.from({ length: HISTORY_LIMIT + 1 }, () => value.review!.history!.past[0]!); },
    (value: CreatorDraft) => { value.review!.history!.present.timestamp = -1; },
  ]) {
    const value: CreatorDraft = JSON.parse(JSON.stringify(draft()));
    damage(value);
    const storage = memoryStorage();
    storage.setItem(CREATOR_DRAFT_KEY, JSON.stringify(value));
    const parsed = readLocalDraft(storage, baseline).draft!;
    assert.equal(parsed.preset.name, "Keep my design");
    assert.deepEqual(parsed.review?.baseline, baseline);
    assert.equal(parsed.review?.history, undefined);
    assert.equal(parsed.review?.historyIncomplete, true);
    assert.equal(resume(parsed).store.get(presetBuilderAtom).name, "Keep my design");
  }
});

test("a damaged comparison baseline falls back safely without losing the current preset", () => {
  const { draft, rename, baseline } = fixture();
  rename("Keep my design");
  const value = draft();
  const raw = JSON.stringify({ ...value, review: { ...value.review, baseline: { invalid: true } } });
  const storage = memoryStorage();
  storage.setItem(CREATOR_DRAFT_KEY, raw);
  const parsed = readLocalDraft(storage, baseline).draft!;
  assert.equal(parsed.preset.name, "Keep my design");
  assert.equal(parsed.review, undefined);
  assert.equal(storage.getItem(CREATOR_DRAFT_KEY), raw);
});

test("design fingerprints ignore stored review metadata and quota errors keep the previous complete draft", () => {
  const { store, draft, baseline, rename } = fixture();
  assert.equal(draftFingerprint(draft()), draftFingerprint(baseline));
  rename("First");
  const storage = memoryStorage();
  const raw = writeLocalDraft(storage, draft(), null);
  store.set(undoCreatorAtom);
  assert.equal(draftFingerprint(draft()), draftFingerprint(baseline));
  const blocked: DraftStorage = {
    ...storage,
    setItem: () => { throw new Error("Quota exceeded"); },
  };
  assert.throws(() => writeLocalDraft(blocked, draft(), raw), /Quota exceeded/);
  assert.equal(storage.getItem(CREATOR_DRAFT_KEY), raw);
});
