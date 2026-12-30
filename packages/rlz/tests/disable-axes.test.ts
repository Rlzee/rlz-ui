import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { Project } from "ts-morph";
import { transformPresetComponent } from "@rlzee/preset-transform";

const ui = (path: string) => new URL(`../../ui/${path}`, import.meta.url);
const requireFromUi = createRequire(ui("package.json"));
const { cva } = requireFromUi("class-variance-authority");
const { cn } = requireFromUi("cn");
async function fixture(id: string) {
  const project = new Project({
    tsConfigFilePath: fileURLToPath(ui("tsconfig.json")),
    skipAddingFilesFromTsConfig: true,
    compilerOptions: { declaration: false, declarationMap: false },
  });
  const source = project.createSourceFile(fileURLToPath(ui(`src/components/ui/test-disabled-${id}.tsx`)),
    await readFile(ui(`src/components/ui/${id}.tsx`), "utf8"));
  return { source, project };
}
function diagnostics(project: Project) {
  return project.getPreEmitDiagnostics().map((entry) => ({
    file: entry.getSourceFile()?.getBaseName(),
    line: entry.getLineNumber(),
    message: entry.getMessageText(),
  }));
}

test("Input edits its color without changing sibling variants", async () => {
  const { source } = await fixture("input");
  assert.deepEqual(transformPresetComponent(source, "input", {
    variants: { variant: [{ value: "primary", classes: "bg-violet-500" }, { value: "secondary" }] },
  }), { variants: [], parts: [] });
  const variants = runInNewContext(source.getVariableDeclarationOrThrow("inputVariants").getInitializerOrThrow().getText(), { cva });
  assert.ok(cn(variants({ variant: "primary" })).includes("bg-violet-500"));
  assert.ok(!cn(variants({ variant: "primary" })).includes("bg-input"));
  assert.ok(cn(variants({ variant: "secondary" })).includes("bg-accent/60"));
});

test("removing the Input axis keeps base styling and generates valid types", async () => {
  const { source, project } = await fixture("input");
  assert.deepEqual(transformPresetComponent(source, "input", {
    variants: { variant: [] },
  }), { variants: [], parts: [] });
  assert.ok(source.getFullText().includes("h-9"));
  assert.ok(source.getFullText().includes("rounded-md"));
  assert.ok(!source.getFullText().includes("bg-input"));
  project.createSourceFile(fileURLToPath(ui("src/components/ui/test-disabled-input-consumer.tsx")), `
    import { Input } from "./test-disabled-input";
    const normal = <Input />;
    // @ts-expect-error the variant axis was removed
    const invalid = <Input variant="primary" />;
  `);
  assert.deepEqual(diagnostics(project), []);
});

test("removing every Button axis inlines classes and preserves caller className", async () => {
  const { source, project } = await fixture("button");
  assert.deepEqual(transformPresetComponent(source, "button", {
    variants: { variant: [], size: [] },
    partClasses: { Root: "inline-flex rounded-full p-4" },
  }), { variants: [], parts: [] });
  assert.ok(!source.getFullText().includes("cva("));
  assert.ok(source.getVariableDeclarationOrThrow("buttonVariants").getInitializerOrThrow().getText().includes("=>"));
  assert.ok(source.getFullText().includes("rounded-full"));
  assert.ok(source.getFullText().includes("className"));
  assert.ok(!source.getFullText().includes('from "class-variance-authority"'));
  project.createSourceFile(fileURLToPath(ui("src/components/ui/test-disabled-button-consumer.tsx")), `
    import { Button } from "./test-disabled-button";
    const normal = <Button className="p-8">Save</Button>;
    // @ts-expect-error the size axis was removed
    const invalidSize = <Button size="sm" />;
    // @ts-expect-error the variant axis was removed
    const invalidVariant = <Button variant="primary" />;
  `);
  assert.deepEqual(diagnostics(project), []);
});

test("removing every Input axis removes CVA without breaking its input behavior", async () => {
  const { source, project } = await fixture("input");
  assert.deepEqual(transformPresetComponent(source, "input", {
    variants: { variant: [] },
  }), { variants: [], parts: [] });
  assert.ok(!source.getFullText().includes("cva("));
  assert.deepEqual(diagnostics(project), []);
});

test("removing Input's public axis keeps its dependency graph typed and its shared styles exported", async () => {
  const project = new Project({
    tsConfigFilePath: fileURLToPath(ui("tsconfig.json")),
    skipAddingFilesFromTsConfig: true,
    compilerOptions: { declaration: false, declarationMap: false },
  });
  const edits = { input: { variants: { variant: [] }, partClasses: { Root: "border bg-cyan-100 px-3" } } };
  for (const id of ["input", "input-group", "textarea", "autocomplete", "combobox", "menu"]) {
    const source = project.createSourceFile(fileURLToPath(ui(`src/components/ui/${id}.tsx`)),
      await readFile(ui(`src/components/ui/${id}.tsx`), "utf8"), { overwrite: true });
    const result = transformPresetComponent(source, id, edits[id as keyof typeof edits], edits);
    assert.deepEqual(result, { variants: [], parts: [] }, id);
    assert.ok(!source.getFullText().includes('InputProps["variant"]'), id);
    assert.ok(!source.getFullText().includes("variant?: InputVariant"), id);
    assert.ok(!source.getFullText().includes("data-variant={"), id);
    if (id === "input") {
      assert.ok(!source.getFullText().includes("cva("));
      assert.ok(!source.getFullText().includes("variant?:"));
      assert.ok(source.getVariableDeclaration("inputVariants"));
    }
  }
  project.createSourceFile(fileURLToPath(ui("src/components/ui/no-input-axis-consumer.tsx")), `
    import { Input } from "./input";
    import { InputGroup } from "./input-group";
    import { Textarea } from "./textarea";
    import { Combobox } from "./combobox";
    const normal = <Input />;
    const group = <InputGroup><Input /></InputGroup>;
    const textarea = <Textarea />;
    const field = <Combobox.Field />;
    // @ts-expect-error the preset removes the public variant prop
    const invalid = <Input variant="primary" />;
  `);
  assert.deepEqual(diagnostics(project), []);
});

test("a compound component remains typed when its last axis is removed", async () => {
  const { source, project } = await fixture("dialog");
  assert.deepEqual(transformPresetComponent(source, "dialog", {
    variants: { variant: [] },
  }), { variants: [], parts: [] });
  assert.ok(!source.getFullText().includes("cva("));
  assert.deepEqual(diagnostics(project), []);
});

test("fixed internal calls are protected instead of silently removing required branches", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile("/fixed.tsx", `
    const styles = cva("p-4", { variants: { variant: { normal: "", special: "p-8" } } });
    function Root({ variant }) { return <div data-slot="fixed" className={styles({ variant })} />; }
    function Internal() { return <div className={styles({ variant: "special" })} />; }
  `);
  const before = source.getFullText();
  const result = transformPresetComponent(source, "fixed", { variants: { variant: [] } });
  assert.match(result.variants[0]!, /fixed internal/);
  assert.equal(source.getFullText(), before);
});

test("variant-free output typechecks across the component registry when no fixed internal branch prevents removal", async () => {
  const registry = JSON.parse(await readFile(ui("registry.json"), "utf8"));
  const project = new Project({
    tsConfigFilePath: fileURLToPath(ui("tsconfig.json")),
    skipAddingFilesFromTsConfig: true,
    compilerOptions: { declaration: false, declarationMap: false },
  });
  const covered: string[] = [];
  for (const [id, item] of Object.entries(registry.items) as [string, any][]) {
    if (!item.capabilities?.variants?.length) continue;
    const source = project.createSourceFile(fileURLToPath(ui(`src/${item.path.replace(/([^/]+)\.tsx$/, "no-axes-$1.tsx")}`)),
      await readFile(ui(`src/${item.path}`), "utf8"));
    const result = transformPresetComponent(source, id, {
      variants: Object.fromEntries(item.capabilities.variants.map(({ name }: { name: string }) => [name, []])),
    });
    if (result.variants.length) { source.forget(); continue; }
    covered.push(id);
    assert.ok(!source.getFullText().includes("cva("), id);
  }
  assert.ok(covered.includes("button") && covered.includes("input") && covered.includes("dialog"));
  assert.deepEqual(diagnostics(project), []);
});
