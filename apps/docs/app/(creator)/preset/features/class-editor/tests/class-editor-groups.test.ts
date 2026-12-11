import assert from "node:assert/strict";
import { test } from "node:test";
import {
  classGroup,
  groupedClasses,
  replaceClass,
  splitClassVariants,
} from "@creator/features/class-editor/lib/class-editor-groups";

test("groups complex Tailwind classes without parsing colons inside arbitrary values", () => {
  const cases = {
    "inline-flex": "Layout",
    "min-w-0": "Sizing",
    "px-[calc(--spacing(3)-1px)]": "Spacing",
    "text-base": "Typography",
    "text-foreground": "Colors & backgrounds",
    "rounded-lg": "Borders & rings",
    "[transition:background-color_500ms,box-shadow_150ms]": "Effects & motion",
    "cursor-not-allowed": "Interaction",
    "focus-visible:aria-invalid:ring-destructive/16": "States",
    "sm:leading-7.5": "Responsive",
    "dark:not-disabled:not-focus-visible:inset-shadow-white/6": "Dark mode",
    "[&::-webkit-search-cancel-button]:appearance-none": "Advanced selectors",
    "autofill:[-webkit-text-fill-color:var(--foreground)]": "States",
    "ui-title": "Other",
  };
  for (const [token, expected] of Object.entries(cases)) {
    assert.equal(classGroup(token), expected, token);
  }
  assert.deepEqual(
    splitClassVariants(
      "[&:is(:hover,:focus)]:bg-[url('https://example.com/a:b')]"
    ),
    ["[&:is(:hover,:focus)]", "bg-[url('https://example.com/a:b')]"]
  );
});

test("grouping is visual only and retains duplicates and original indices", () => {
  const value = "text-sm flex hover:text-lg text-sm";
  assert.deepEqual(
    groupedClasses(value).find((group) => group.name === "Typography")?.entries,
    [
      { token: "text-sm", index: 0 },
      { token: "text-sm", index: 3 },
    ]
  );
  assert.equal(
    replaceClass(value, 3, "text-xl"),
    "text-sm flex hover:text-lg text-xl"
  );
  assert.equal(
    replaceClass("flex\n  w-full hover:bg-red-500", 1, ""),
    "flex\n   hover:bg-red-500"
  );
  assert.deepEqual(groupedClasses(" \n "), []);
});
