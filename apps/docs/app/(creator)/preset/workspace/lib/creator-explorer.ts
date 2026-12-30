import { FOUNDATION_TITLE, type DocsNavItem } from "@/lib/docs";
import type { PresetComponentCustomization } from "@rlzee/registry";
import { slugFromId } from "@creator/shared/lib/slug";

function hasValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  // An empty variant list or class string can intentionally disable native styles.
  if (Array.isArray(value)) return true;
  if (typeof value === "object") return Object.values(value).some(hasValue);
  return true;
}

export function editedComponentSlugs(
  edits: Record<string, PresetComponentCustomization>
) {
  return Object.keys(edits).filter((slug) => hasValue(edits[slug]));
}

export function isExplorerItemVisible(
  item: DocsNavItem,
  edited: ReadonlySet<string>,
  added: ReadonlySet<string>,
  selectedId?: string
) {
  return (
    item.section === FOUNDATION_TITLE ||
    edited.has(slugFromId(item.id)) ||
    added.has(item.id) ||
    item.id === selectedId
  );
}
