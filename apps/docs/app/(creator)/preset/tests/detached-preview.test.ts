import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import {
  detachedPreviewHref,
  isPlaygroundState,
  previewChannelName,
  previewSessionFromHash,
} from "@creator/features/live-preview/lib/detached-preview";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";

const session = "0bf3eed1-7770-43da-9277-ddc63c618741";
const otherSession = "af09bfb7-11aa-4311-a562-d18a55c44219";

test("detached preview URLs reuse the dedicated page and keep their session only in the fragment", () => {
  const url = new URL(detachedPreviewHref(session), "https://example.com");
  assert.equal(url.pathname, "/preset/preview");
  assert.equal(url.search, "");
  assert.equal(previewSessionFromHash(url.hash), session);
  assert.notEqual(previewChannelName(session), previewChannelName(otherSession));
  assert.match(previewChannelName(session), /:v1:/);
});

test("missing or invalid preview sessions cannot connect to another Creator", () => {
  for (const hash of ["", "#", "#creator=", "#creator=shared", "#creator=../../draft", "#creator=%", "#other=123"]) {
    assert.equal(previewSessionFromHash(hash), null);
  }
});

test("preview receivers accept live state while ignoring unrelated or malformed payloads", () => {
  const state: PlaygroundState = {
    preset: structuredClone(defaultPreset),
    edits: {},
    selected: { id: "colors" },
    groups: [],
    selectedGroup: "",
    dark: false,
  };
  assert.equal(isPlaygroundState(state), true);
  assert.equal(isPlaygroundState({ ...state, selected: null }), true);
  for (const invalid of [
    null,
    {},
    { ...state, preset: null },
    { ...state, preset: { ...state.preset, base: {} } },
    { ...state, edits: [] },
    { ...state, groups: null },
    { ...state, selected: { id: 123 } },
    { ...state, dark: "yes" },
  ]) assert.equal(isPlaygroundState(invalid), false);
});
