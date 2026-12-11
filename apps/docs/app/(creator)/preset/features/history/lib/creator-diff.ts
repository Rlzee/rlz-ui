import type { CreatorDraftContent } from "@creator/features/draft/lib/creator-draft";

export type DiffLine = { number: number; text: string };
export type DiffRow = {
  kind: "equal" | "change";
  before?: DiffLine;
  after?: DiffLine;
};
export type DiffSection = {
  id: string;
  title: string;
  rows: DiffRow[];
  added: number;
  removed: number;
};
type Operation = { kind: "equal" | "add" | "remove"; text: string };

// Sort object keys, but preserve array ordering. Property insertion order alone
// must not appear as a design change after an import.
export function diffJson(value: unknown): string {
  if (value === undefined) return "";
  return JSON.stringify(value, (_key, item) => {
    if (item && typeof item === "object" && !Array.isArray(item)) {
      return Object.fromEntries(
        Object.keys(item).sort().map((key) => [key, item[key]])
      );
    }
    return item;
  }, 2);
}

/** Line diff with a bounded LCS matrix, avoiding unbounded memory on large imports. */
export function diffLines(before: string, after: string): DiffRow[] {
  const left = before === "" ? [] : before.split("\n");
  const right = after === "" ? [] : after.split("\n");
  let prefix = 0;
  while (prefix < left.length && prefix < right.length && left[prefix] === right[prefix])
    prefix++;
  let suffix = 0;
  while (
    suffix < left.length - prefix && suffix < right.length - prefix &&
    left[left.length - 1 - suffix] === right[right.length - 1 - suffix]
  ) suffix++;
  const a = left.slice(prefix, left.length - suffix);
  const b = right.slice(prefix, right.length - suffix);
  const operations: Operation[] = left.slice(0, prefix).map((text) => ({ kind: "equal", text }));
  if ((a.length + 1) * (b.length + 1) <= 2_000_000) {
    const width = b.length + 1;
    const lengths = new Uint32Array((a.length + 1) * width);
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        lengths[i * width + j] = a[i] === b[j]
          ? lengths[(i + 1) * width + j + 1]! + 1
          : Math.max(lengths[(i + 1) * width + j]!, lengths[i * width + j + 1]!);
      }
    }
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        operations.push({ kind: "equal", text: a[i++]! });
        j++;
      } else if (i < a.length && (j === b.length || lengths[(i + 1) * width + j]! >= lengths[i * width + j + 1]!)) {
        operations.push({ kind: "remove", text: a[i++]! });
      } else {
        operations.push({ kind: "add", text: b[j++]! });
      }
    }
  } else {
    for (const text of a) operations.push({ kind: "remove", text });
    for (const text of b) operations.push({ kind: "add", text });
  }
  for (const text of left.slice(left.length - suffix))
    operations.push({ kind: "equal", text });

  const rows: DiffRow[] = [];
  let oldNumber = 1;
  let newNumber = 1;
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i++)
      rows.push({ kind: "change", before: removed[i], after: added[i] });
    removed = [];
    added = [];
  };
  for (const operation of operations) {
    if (operation.kind === "equal") {
      flush();
      rows.push({
        kind: "equal",
        before: { number: oldNumber++, text: operation.text },
        after: { number: newNumber++, text: operation.text },
      });
    } else if (operation.kind === "remove") {
      removed.push({ number: oldNumber++, text: operation.text });
    } else {
      added.push({ number: newNumber++, text: operation.text });
    }
  }
  flush();
  return rows;
}

export type DiffBlock =
  | { kind: "rows"; id: number; rows: DiffRow[] }
  | { kind: "context"; id: number; rows: DiffRow[] };

export function diffBlocks(rows: DiffRow[], context = 3): DiffBlock[] {
  const blocks: DiffBlock[] = [];
  let index = 0;
  while (index < rows.length) {
    const start = index;
    const equal = rows[index]!.kind === "equal";
    while (index < rows.length && (rows[index]!.kind === "equal") === equal) index++;
    const run = rows.slice(start, index);
    const leading = start === 0 ? 0 : context;
    const trailing = index === rows.length ? 0 : context;
    if (!equal || run.length <= leading + trailing + 1) {
      blocks.push({ kind: "rows", id: start, rows: run });
    } else {
      if (leading) blocks.push({ kind: "rows", id: start, rows: run.slice(0, leading) });
      blocks.push({ kind: "context", id: start + leading, rows: run.slice(leading, run.length - trailing) });
      if (trailing) blocks.push({ kind: "rows", id: index - trailing, rows: run.slice(-trailing) });
    }
  }
  return blocks;
}

export function creatorDiffSections(before: CreatorDraftContent, after: CreatorDraftContent): DiffSection[] {
  const sections: DiffSection[] = [];
  const add = (id: string, title: string, left: unknown, right: unknown) => {
    const previous = diffJson(left);
    const current = diffJson(right);
    if (previous === current) return;
    const rows = diffLines(previous, current);
    sections.push({
      id,
      title,
      rows,
      added: rows.filter((row) => row.kind === "change" && row.after).length,
      removed: rows.filter((row) => row.kind === "change" && row.before).length,
    });
  };
  // Registry identity is not a design change (Reset creates a fresh id).
  const info = ({ preset }: CreatorDraftContent) => ({ name: preset.name, description: preset.description });
  add("info", "Preset info", info(before), info(after));
  add("colors", "Colors", before.preset.colors, after.preset.colors);
  add("base", "Base styles", before.preset.base, after.preset.base);
  add("recommendations", "Recommendations", before.preset.recommendations, after.preset.recommendations);
  const components = [...new Set([...Object.keys(before.edits), ...Object.keys(after.edits)])].sort();
  for (const slug of components)
    add(`component:${slug}`, `Components / ${slug}`, before.edits[slug], after.edits[slug]);
  add("groups", "Style groups", before.groups, after.groups);
  add("animations", "Animation settings", before.animationSettings, after.animationSettings);
  return sections;
}
