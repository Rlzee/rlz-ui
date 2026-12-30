import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveComponentCapabilities, type RegistryComponentItem } from "@rlzee/registry";

import { REGISTRY } from "../index";
import { detectedCapabilities } from "../capabilities.detected";
import { dependenciesOf } from "../component-dependencies";
import { capabilitiesOf, partsOf, variantClassesOf } from "../resolve-capabilities";

function componentItem(id: string): RegistryComponentItem {
  const item = REGISTRY.items[id];
  assert.ok(item && item.type === "component", id);
  return item;
}

test("a full exclusion wins over detected capabilities and later overrides", () => {
  assert.equal(
    resolveComponentCapabilities(
      {
        variants: [{ name: "size", values: ["sm"] }],
        parts: ["Root"],
        editableProperties: ["arrow"],
      },
      { exclude: true },
      {
        variants: [{ name: "size", values: ["lg"] }],
        parts: ["Popup"],
        editableProperties: ["blur"],
      }
    ),
    undefined
  );
});

test("individual exclusions still preserve the other capabilities", () => {
  const result = resolveComponentCapabilities(
    { parts: ["Root", "Portal"], editableProperties: ["arrow"] },
    { exclude: { parts: ["Portal"] } }
  );

  assert.deepEqual(result?.parts, ["Root"]);
  assert.deepEqual(result?.editableProperties, ["arrow"]);
});

test("context-menu exposes no registry customization", () => {
  assert.equal(capabilitiesOf("context-menu"), undefined);
  assert.deepEqual(partsOf("context-menu"), []);
  assert.equal(variantClassesOf("context-menu"), undefined);
  assert.equal(componentItem("context-menu").capabilities, undefined);
});

test("menu remains customizable independently of context-menu", () => {
  assert.ok(capabilitiesOf("menu"));
  assert.ok(partsOf("menu").length > 0);
});

test("shortcut exposes its root classes without variants or boolean props", () => {
  assert.deepEqual(capabilitiesOf("shortcut")?.parts, ["Root"]);
  assert.deepEqual(componentItem("shortcut").capabilities, capabilitiesOf("shortcut"));
  assert.deepEqual(partsOf("shortcut"), [
    {
      name: "Root",
      slot: "shortcut",
      classes: "text-muted-foreground/30 ml-auto text-xs tracking-widest",
    },
  ]);
});

test("an unknown component exposes no customization", () => {
  assert.equal(capabilitiesOf("unknown-component"), undefined);
  assert.deepEqual(partsOf("unknown-component"), []);
});

test("x-close exposes its root classes for customization", () => {
  assert.deepEqual(capabilitiesOf("x-close")?.parts, ["Root"]);
  assert.deepEqual(componentItem("x-close").capabilities, capabilitiesOf("x-close"));
  const [root] = partsOf("x-close");
  assert.equal(root?.name, "Root");
  assert.equal(root?.slot, "x-close");
  assert.ok(root?.classes.includes("absolute top-4 right-4"));
  assert.ok(root?.classes.includes("focus:ring-ring"));
});

test("form exposes no registry customization", () => {
  assert.equal(capabilitiesOf("form"), undefined);
  assert.deepEqual(partsOf("form"), []);
  assert.equal(variantClassesOf("form"), undefined);
  assert.equal(componentItem("form").capabilities, undefined);
});

test("collapsible keeps only its styled panel editable", () => {
  assert.deepEqual(capabilitiesOf("collapsible")?.parts, ["Panel"]);
  assert.deepEqual(partsOf("collapsible").map((part) => part.name), ["Panel"]);
});

test("alert-dialog allows viewport customization while keeping blur internal", () => {
  const capabilities = capabilitiesOf("alert-dialog");

  assert.ok(capabilities?.parts?.includes("Popup"));
  assert.ok(capabilities?.editableProperties?.includes("backdrop"));
  assert.ok(!capabilities?.editableProperties?.includes("blur"));
  assert.ok(!capabilities?.editableProperties?.includes("backdropBlur"));
  assert.ok(partsOf("alert-dialog").some((part) => part.name === "Viewport"));
  assert.ok(partsOf("alert-dialog").some((part) => part.name === "Popup"));
});

test("dialog exposes its viewport styles in the resolved registry", () => {
  assert.ok(capabilitiesOf("dialog")?.parts?.includes("Viewport"));
  assert.ok(componentItem("dialog").capabilities?.parts?.includes("Viewport"));
  const viewport = partsOf("dialog").find(({ name }) => name === "Viewport");
  assert.equal(viewport?.slot, "dialog-viewport");
  assert.ok(viewport?.classes.includes("p-4"));
  assert.ok(!partsOf("dialog").some(({ name }) => name === "Close"));
});

test("Input exposes its variant colors without the removed styling flags", () => {
  const classes = variantClassesOf("input");
  assert.equal(classes?.byValue?.variant?.primary, "bg-input");
  assert.equal(classes?.byValue?.variant?.secondary, "bg-accent/60");
  const capabilities = capabilitiesOf("input");
  assert.deepEqual(capabilities?.variants?.map(({ name }) => name), ["variant"]);
  assert.ok(!capabilities?.editableProperties?.includes("unstyled"));
  assert.ok(!capabilities?.editableProperties?.includes("nativeInput"));
});

test("combined overlay Content wrappers are not customization targets", () => {
  for (const id of [
    "alert-dialog",
    "autocomplete",
    "combobox",
    "command",
    "dialog",
    "menu",
    "popover",
    "preview-card",
    "select",
    "tooltip",
  ]) {
    assert.ok(detectedCapabilities[id]?.parts?.includes("Content"), id);
    assert.ok(!capabilitiesOf(id)?.parts?.includes("Content"), id);
    assert.ok(!componentItem(id).capabilities?.parts?.includes("Content"), id);
    assert.ok(!partsOf(id).some(({ name }) => name === "Content"), id);
    assert.ok(partsOf(id).some(({ name }) => name === "Popup"), id);
  }
});

test("Drawer hides its combined Panel while preserving native Content", () => {
  assert.ok(detectedCapabilities.drawer?.parts?.includes("Panel"));
  assert.ok(!capabilitiesOf("drawer")?.parts?.includes("Panel"));
  assert.ok(!componentItem("drawer").capabilities?.parts?.includes("Panel"));
  assert.ok(!partsOf("drawer").some(({ name }) => name === "Panel"));
  assert.ok(partsOf("drawer").some(({ name }) => name === "Popup"));
  assert.ok(capabilitiesOf("drawer")?.parts?.includes("Content"));
  assert.ok(partsOf("drawer").some(({ name }) => name === "Content"));
});

test("Toast Content remains a visual customization target", () => {
  assert.ok(capabilitiesOf("toast")?.parts?.includes("Content"));
  assert.ok(componentItem("toast").capabilities?.parts?.includes("Content"));
  assert.ok(partsOf("toast").some(({ name }) => name === "Content"));
});

test("registered installation dependencies cover source-derived runtime references", () => {
  for (const [id, item] of Object.entries(REGISTRY.items)) {
    if (item.type !== "component") continue;
    for (const dependency of dependenciesOf(id)) {
      if (!dependency.uses.some(({ kind }) => kind !== "types")) continue;
      assert.ok(
        item.registryDependencies?.includes(dependency.component),
        `${id} must install ${dependency.component}`
      );
    }
  }
});
