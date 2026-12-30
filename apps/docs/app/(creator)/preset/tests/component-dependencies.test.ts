import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeComponentDependencies } from "../../../../../../packages/ui/src/scripts/dependency-analyzer";
import {
  dependenciesOf,
  dependentsOf,
  type ComponentDependency,
} from "@rlzee/ui/registry/component-dependencies";

const registryPaths = {
  autocomplete: "components/ui/autocomplete.tsx",
  input: "components/ui/input.tsx",
  button: "components/ui/button.tsx",
};
const analyze = (text: string) =>
  analyzeComponentDependencies({
    fileName: "autocomplete.tsx",
    sourcePath: registryPaths.autocomplete,
    text,
    registryPaths,
  });

test("dependency analysis distinguishes rendered components, variant helpers and types on their owning part", () => {
  const graph = analyze(`
    import { Input as Field, type InputProps } from "@rlzee/ui/components/ui/input";
    import { buttonVariants as sizes, type ButtonProps } from "./button";
    function AutocompleteRoot() { return null; }
    function AutocompleteInput({ variant }: { variant?: InputProps["variant"] }) {
      return <Primitive.Input data-slot="autocomplete-input" render={<Field variant={variant} />} />;
    }
    function AutocompleteTrigger({ size }: { size?: ButtonProps["size"] }) {
      return <button data-slot="autocomplete-trigger" className={cn(sizes({ size, variant: null } as ButtonProps))} />;
    }
    const Autocomplete = Object.assign(AutocompleteRoot, { Input: AutocompleteInput, Trigger: AutocompleteTrigger });
  `);
  const input = graph.find(({ component }) => component === "input")!;
  assert.ok(
    input.uses.some(
      (use) =>
        use.kind === "render" &&
        use.symbol === "Input" &&
        use.part === "Input" &&
        use.slot === "autocomplete-input" &&
        use.props?.includes("variant")
    )
  );
  assert.ok(
    input.uses.some(
      (use) => use.kind === "types" && use.symbol === "InputProps"
    )
  );
  const helper = graph
    .find(({ component }) => component === "button")!
    .uses.find(({ kind }) => kind === "variants")!;
  assert.equal(helper.symbol, "buttonVariants");
  assert.equal(helper.part, "Trigger");
  assert.deepEqual(helper.props, ["size"]);
});

test("unused imports and primitives are not dependencies; type references are not runtime sharing", () => {
  const graph = analyze(`
    import { Input } from "./input";
    import type { ButtonProps } from "./button";
    import { Combobox } from "@base-ui/react/combobox";
    function Example(props: ButtonProps) { return <Combobox.Root />; }
  `);
  assert.deepEqual(
    graph.map(({ component }) => component),
    ["button"]
  );
  assert.ok(graph[0]!.uses.every(({ kind }) => kind === "types"));
  assert.deepEqual(dependentsOf("button", { autocomplete: graph }), []);
});

test("aliases, namespaces, createElement, static classes and shadowed parameters are recognized", () => {
  const graph = analyze(`
    import * as Fields from "./input";
    import { Button as Action, buttonDefaultClass } from "./button";
    function Example() {
      return <div className={cn(buttonDefaultClass)}><Fields.Input />{React.createElement(Action)}</div>;
    }
    function Shadowed(Action) { return <Action />; }
  `);
  const input = graph.find(({ component }) => component === "input")!;
  assert.ok(
    input.uses.some(
      ({ kind, symbol }) => kind === "render" && symbol === "Input"
    )
  );
  const button = graph.find(({ component }) => component === "button")!;
  assert.equal(button.uses.filter(({ kind }) => kind === "render").length, 1);
  assert.ok(
    button.uses.some(
      ({ kind, symbol }) =>
        kind === "classes" && symbol === "buttonDefaultClass"
    )
  );
});

test("reverse dependencies include shortest indirect paths, excluding type-only edges and cycles", () => {
  const render = (component: string): ComponentDependency => ({
    component,
    uses: [{ kind: "render", symbol: component }],
  });
  const graph = {
    middle: [render("input")],
    leaf: [render("middle")],
    input: [render("leaf")],
    types: [
      {
        component: "input",
        uses: [{ kind: "types" as const, symbol: "InputProps" }],
      },
    ],
  };
  assert.deepEqual(dependentsOf("input", graph), [
    { component: "middle", via: [] },
    { component: "leaf", via: ["middle"] },
  ]);
});

test("component aliases exported as compound roots are runtime references too", () => {
  const graph = analyze(`
    import { Input } from "./input";
    const FieldRoot = Input;
    const Field = Object.assign(FieldRoot, {});
    function Shadowed({ Input }) { return <Input />; }
  `);
  assert.deepEqual(graph, [
    {
      component: "input",
      uses: [{ kind: "render", symbol: "Input", part: "Root" }],
    },
  ]);
});

test("real registry detects Input consumers and Select's Button size and outline variant dependency", () => {
  assert.deepEqual(dependenciesOf("constructor"), []);
  assert.ok(
    dependenciesOf("autocomplete").some(
      ({ component, uses }) =>
        component === "input" &&
        uses.some(({ kind, part }) => kind === "render" && part === "Input")
    )
  );
  assert.ok(
    dependentsOf("input").some(({ component }) => component === "autocomplete")
  );
  const helper = dependenciesOf("select")
    .find(({ component }) => component === "button")!
    .uses.find(({ kind }) => kind === "variants")!;
  assert.deepEqual(helper.props, ["size", "variant"]);
});
