import type { CreatorDraftContent } from "@creator/features/draft/lib/creator-draft";
import { diffJson } from "./creator-diff";

export type CreatorHistoryDescription = {
  kind: "session" | "info" | "colors" | "base" | "component" | "groups" | "animation" | "reset" | "import" | "preset" | "restore";
  title: string;
  detail: string;
};

const same = (before: unknown, after: unknown) =>
  Object.is(before, after) || diffJson(before) === diffJson(after);

function changedKeys(before: Record<string, unknown>, after: Record<string, unknown>) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((key) => !same(before[key], after[key]));
}

/** Describe the committed snapshot, not transient UI selection or text drafts. */
export function describeCreatorChange(
  before: CreatorDraftContent,
  after: CreatorDraftContent
): CreatorHistoryDescription {
  if (!same(before.groups, after.groups)) {
    const left = Object.fromEntries(before.groups.map((group) => [group.id, group]));
    const right = Object.fromEntries(after.groups.map((group) => [group.id, group]));
    const ids = changedKeys(left, right);
    return {
      kind: "groups",
      title: ids.length === 1
        ? !left[ids[0]!] ? "Style group created" : !right[ids[0]!] ? "Style group removed" : "Style group updated"
        : "Style groups updated",
      detail: ids.map((id) => (right[id] ?? left[id])!.name).join(", "),
    };
  }
  if (!same(before.animationSettings, after.animationSettings) ||
      !same(before.preset.base.animations, after.preset.base.animations)) {
    const keys = changedKeys(before.animationSettings, after.animationSettings);
    let detail = "Preset animations";
    if (keys.length === 1) {
      try {
        const parts: unknown = JSON.parse(keys[0]!);
        if (Array.isArray(parts) && parts.every((part) => typeof part === "string"))
          detail = parts.join(" · ");
      } catch {
        // Imported settings may have an unfamiliar key; keep the generic label.
      }
    } else if (keys.length > 1) detail = `${keys.length} animation settings`;
    return { kind: "animation", title: "Animation updated", detail };
  }
  const components = changedKeys(before.edits, after.edits);
  if (components.length) {
    return {
      kind: "component",
      title: components.length === 1 ? "Component updated" : "Components updated",
      detail: components.join(", "),
    };
  }
  if (!same(before.preset.colors, after.preset.colors)) {
    const tokens = (content: CreatorDraftContent) => Object.fromEntries(
      content.preset.colors.flatMap((group) => group.tokens.map((token) => [token.cssVar, token]))
    );
    const left = tokens(before);
    const right = tokens(after);
    const keys = changedKeys(left, right);
    const key = keys[0];
    if (keys.length === 1 && key) {
      const token = right[key] ?? left[key]!;
      const modes = (["light", "dark"] as const)
        .filter((mode) => !same(left[key]?.[mode], right[key]?.[mode]));
      return {
        kind: "colors",
        title: "Color updated",
        detail: [token.label, ...modes.map((mode) => mode === "light" ? "Light" : "Dark"), key].join(" · "),
      };
    }
    return { kind: "colors", title: "Palette updated", detail: keys.length ? `${keys.length} color tokens` : "Color sections" };
  }
  if (!same(before.preset.base, after.preset.base)) {
    return {
      kind: "base",
      title: "Base styles updated",
      detail: changedKeys(before.preset.base, after.preset.base).join(" · "),
    };
  }
  if (!same(before.preset.recommendations, after.preset.recommendations))
    return { kind: "preset", title: "Recommendations updated", detail: "Typography, icons and preferences" };
  if (before.preset.name !== after.preset.name)
    return { kind: "info", title: "Preset renamed", detail: `${before.preset.name || "Untitled"} → ${after.preset.name || "Untitled"}` };
  if (before.preset.description !== after.preset.description)
    return { kind: "info", title: "Description updated", detail: after.preset.name || "Untitled preset" };
  return { kind: "preset", title: "Preset updated", detail: after.preset.name || "Untitled preset" };
}
