import assert from "node:assert/strict";
import { test } from "node:test";
import { partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import {
  defaultStyleGroups,
  applySavedGroupStyles,
  type StyleGroup,
} from "@creator/features/style-groups/lib/style-groups";
import {
  partGroupStatuses,
  sharedClassAnnotations,
  sharedAppearanceAnnotations,
} from "@creator/features/style-groups/lib/style-group-status";
import { DEFAULT_ANIMATION } from "@creator/features/animation/lib/animation-model";

const member = { component: "select", part: "Popup" };
const group: StyleGroup = {
  id: "surfaces",
  name: "Surfaces",
  members: [member],
  classes: "border bg-popover hover:opacity-90",
  values: { rounded: "md" },
};

test("native suggested groups have no false differences, including unrelated native classes", () => {
  for (const group of defaultStyleGroups()) {
    for (const member of group.members) {
      const classes = partsOf(member.component).find(
        ({ name }) => name === member.part
      )!.classes;
      assert.deepEqual(
        partGroupStatuses([group], member, classes, defaultPreset)[0]!
          .differences,
        [],
        `${group.name}: ${member.component}.${member.part}`
      );
    }
  }
});

test("only changes to shared classes and properties are flagged, not independent utilities or order", () => {
  const classes = "hover:opacity-90 rounded-md px-9 border bg-popover text-sm";
  assert.deepEqual(
    partGroupStatuses([group], member, classes)[0]!.differences,
    []
  );
  const changed = partGroupStatuses(
    [group],
    member,
    classes.replace("bg-popover", "bg-red-500")
  );
  assert.deepEqual(changed[0]!.differences, [
    {
      key: "bg-popover",
      kind: "changed",
      expected: ["bg-popover"],
      actual: ["bg-red-500"],
    },
  ]);
  const missing = partGroupStatuses(
    [group],
    member,
    classes.replace("rounded-md", "")
  )[0]!.differences;
  assert.deepEqual(missing, [
    {
      key: "rounded-md",
      kind: "changed",
      expected: ["rounded-md"],
      actual: [],
    },
  ]);
});

test("overlapping utilities are review warnings rather than definitive CSS conflicts", () => {
  const padded = { ...group, classes: "p-4", values: {} };
  const status = partGroupStatuses([padded], member, "p-4 px-2 text-sm")[0]!;
  assert.deepEqual(status.differences, [
    {
      key: "p-4",
      kind: "overlap",
      expected: ["p-4"],
      actual: ["px-2"],
    },
  ]);
});

test("important overrides of shared utilities are surfaced without confusing other states", () => {
  const padded = { ...group, classes: "py-2", values: {} };
  const status = partGroupStatuses(
    [padded],
    member,
    "py-2 !py-4 hover:!py-6"
  )[0]!;
  assert.deepEqual(status.differences, [
    {
      key: "py-2",
      kind: "overlap",
      expected: ["py-2"],
      actual: ["!py-4"],
    },
  ]);
});

test("independent line height and font size remain independent in either order", () => {
  for (const classes of [
    "leading-4 text-sm",
    "text-sm leading-4",
    "text-sm !leading-4",
  ]) {
    const textGroup = { ...group, classes: "", values: { text: "sm" } };
    assert.deepEqual(
      partGroupStatuses([textGroup], member, classes)[0]!.differences,
      []
    );
  }
  const leadingGroup = { ...group, classes: "", values: { leading: "4" } };
  assert.deepEqual(
    partGroupStatuses([leadingGroup], member, "leading-4 text-sm")[0]!
      .differences,
    []
  );
});

test("state-specific shared classes do not confuse unrelated states or responsive overrides", () => {
  const status = partGroupStatuses(
    [group],
    member,
    "border rounded-md bg-popover hover:opacity-50 focus:opacity-20 md:rounded-lg"
  )[0]!;
  assert.deepEqual(status.differences, [
    {
      key: "hover:opacity-90",
      kind: "changed",
      expected: ["hover:opacity-90"],
      actual: ["hover:opacity-50"],
    },
  ]);
});

test("membership is exact, can include multiple groups, and annotations identify the source group", () => {
  assert.deepEqual(
    partGroupStatuses([group], { ...member, part: "Trigger" }, ""),
    []
  );
  const other = {
    ...group,
    id: "second",
    name: "Shape",
    classes: "",
    values: { rounded: "md" },
  };
  const statuses = partGroupStatuses(
    [group, other],
    member,
    "border rounded-lg bg-popover hover:opacity-90"
  );
  assert.equal(statuses.length, 2);
  const annotations = sharedClassAnnotations(statuses);
  assert.deepEqual(annotations["rounded-lg"], {
    groups: ["Surfaces", "Shape"],
    changed: true,
  });
  assert.deepEqual(annotations["bg-popover"], {
    groups: ["Surfaces"],
    changed: false,
  });
});

test("saved group animations supersede native shared animation tokens without false warnings", () => {
  const popupMember = { component: "dialog", part: "Popup" };
  const animated: StyleGroup = {
    id: "animation",
    name: "Transitions",
    members: [popupMember],
    classes: "data-open:animate-in",
    values: {},
    animations: { enter: { mode: "none" } },
  };
  const applied = applySavedGroupStyles(defaultPreset, {}, animated);
  const classes =
    applied.edits.dialog?.partClasses?.Popup ??
    partsOf("dialog").find(({ name }) => name === "Popup")!.classes;
  assert.deepEqual(
    partGroupStatuses([animated], popupMember, classes, applied.preset)[0]!
      .differences,
    []
  );
  const changed = partGroupStatuses(
    [animated],
    popupMember,
    `${classes} data-open:animate-in`,
    applied.preset
  )[0]!;
  assert.deepEqual(changed.differences, [
    {
      key: "enter animation",
      kind: "changed",
      expected: [],
      actual: ["data-open:animate-in"],
    },
  ]);
});

test("status calculation never writes to the preset, groups or other members", () => {
  const groups = defaultStyleGroups();
  const before = JSON.stringify({ groups, defaultPreset });
  for (const item of groups)
    for (const part of item.members)
      partGroupStatuses(groups, part, "", defaultPreset);
  assert.equal(JSON.stringify({ groups, defaultPreset }), before);
});

test("appearance controls identify shared properties and changed overlaps without marking independent fields", () => {
  const padded = { ...group, classes: "p-4", values: { rounded: "md" } };
  const fields = sharedAppearanceAnnotations(
    partGroupStatuses([padded], member, "p-4 px-2 rounded-md text-sm")
  );
  assert.deepEqual(fields.p, { groups: ["Surfaces"], changed: true });
  assert.deepEqual(fields.px, { groups: ["Surfaces"], changed: true });
  assert.deepEqual(fields.rounded, { groups: ["Surfaces"], changed: false });
  assert.equal(fields.text, undefined);
});

test("custom shared animation classes are checked using their existing compiled name", () => {
  const popupMember = { component: "dialog", part: "Popup" };
  const animated: StyleGroup = {
    id: "animation",
    name: "Transitions",
    members: [popupMember],
    values: {},
    animations: {
      enter: {
        mode: "custom",
        animation: {
          ...structuredClone(DEFAULT_ANIMATION),
          keyframes: [
            { offset: 0, opacity: 0, rotate: 0 },
            { offset: 0.4, opacity: 0.8, rotate: 45 },
            { offset: 1, opacity: 1, rotate: 90 },
          ],
        },
      },
    },
  };
  const applied = applySavedGroupStyles(defaultPreset, {}, animated);
  const classes = applied.edits.dialog!.partClasses!.Popup!;
  const status = partGroupStatuses(
    [animated],
    popupMember,
    classes,
    applied.preset
  )[0]!;
  assert.deepEqual(status.differences, []);
  const token = status.sharedClasses.find((token) =>
    token.includes("animate-creator-")
  )!;
  assert.ok(token);
  const removed = classes
    .split(" ")
    .filter((item) => item !== token)
    .join(" ");
  const changed = partGroupStatuses(
    [animated],
    popupMember,
    removed,
    applied.preset
  )[0]!;
  assert.equal(changed.differences[0]?.key, "enter animation");
});
