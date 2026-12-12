import type { PlaygroundState } from "./playground-state";

export const PLAYGROUND_DISCONNECTED = "rlz:playground:disconnected";
const SESSION_PATTERN = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export function previewSessionFromHash(hash: string): string | null {
  const id = new URLSearchParams(hash.replace(/^#/, "")).get("creator");
  return id && SESSION_PATTERN.test(id) ? id : null;
}

export function previewChannelName(session: string) {
  return `rlz:creator-preview:v1:${session}`;
}

export function detachedPreviewHref(session: string) {
  // The channel id stays in the browser; it is not sent to the preview server.
  return `/preset/preview#creator=${encodeURIComponent(session)}`;
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Reject unrelated/malformed messages before handing them to the live canvas. */
export function isPlaygroundState(value: unknown): value is PlaygroundState {
  return (
    record(value) &&
    record(value.preset) &&
    record(value.preset.base) &&
    record(value.preset.base.layout) &&
    record(value.preset.base.typography) &&
    Array.isArray(value.preset.colors) &&
    record(value.edits) &&
    Array.isArray(value.groups) &&
    typeof value.selectedGroup === "string" &&
    typeof value.dark === "boolean" &&
    (value.selected === null ||
      (record(value.selected) && typeof value.selected.id === "string"))
  );
}
