import assert from "node:assert/strict";
import { test } from "node:test";
import { FOUNDATION_TITLE, type DocsNavItem } from "@/lib/docs";
import {
  editedComponentSlugs,
  isExplorerItemVisible,
} from "@creator/workspace/lib/creator-explorer";

const button: DocsNavItem = {
  id: "/docs/components/button",
  name: "Button",
  section: "Components",
};

test("the explorer includes foundations, edited components and explicitly added or selected items", () => {
  const empty = new Set<string>();
  assert.equal(
    isExplorerItemVisible(
      { id: "colors", name: "Colors", section: FOUNDATION_TITLE },
      empty,
      empty
    ),
    true
  );
  assert.equal(isExplorerItemVisible(button, empty, empty), false);
  assert.equal(isExplorerItemVisible(button, new Set(["button"]), empty), true);
  assert.equal(
    isExplorerItemVisible(button, empty, new Set([button.id])),
    true
  );
  assert.equal(isExplorerItemVisible(button, empty, empty, button.id), true);
});

test("empty edit containers are excluded but explicit removals remain modifications", () => {
  assert.deepEqual(
    editedComponentSlugs({
      button: { partClasses: { Root: "" } },
      input: { variants: { size: [] } },
      badge: { partClasses: {}, props: {}, variants: {}, defaultVariants: {} },
      card: {},
    }),
    ["button", "input"]
  );
});
