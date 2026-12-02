import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { Project } from "ts-morph";
import { transformPresetComponent } from "@rlz/preset-transform";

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

test("Input edits its conditional color without overriding unstyled=true", async () => {
  const { source } = await fixture("input");
  assert.deepEqual(transformPresetComponent(source, "input", {
    variants: { variant: [{ value: "primary", classes: "bg-violet-500" }, { value: "secondary" }] },
  }), { variants: [], parts: [] });
  const variants = runInNewContext(source.getVariableDeclarationOrThrow("inputVariants").getInitializerOrThrow().getText(), { cva });
  assert.ok(cn(variants({ variant: "primary", unstyled: false })).includes("bg-violet-500"));
  assert.ok(!cn(variants({ variant: "primary", unstyled: false })).includes("bg-input"));
  assert.ok(!cn(variants({ variant: "primary", unstyled: true })).includes("bg-violet-500"));
  assert.ok(cn(variants({ variant: "secondary", unstyled: false })).includes("bg-accent/60"));
});

test("removing one Input axis keeps its other conditional styling and generates valid types", async () => {
  const { source, project } = await fixture("input");
  assert.deepEqual(transformPresetComponent(source, "input", {
    variants: { variant: [] },
  }), { variants: [], parts: [] });
  const cvaExpression = source.getVariableDeclarationOrThrow("inputVariants").getInitializerOrThrow().getText();
  const variants = runInNewContext(cvaExpression, { cva });
  assert.ok(cn(variants({ unstyled: false })).includes("h-9"));
  assert.ok(!cn(variants({ unstyled: true })).includes("rounded-md"));
  assert.ok(!cvaExpression.includes("bg-input"));
  project.createSourceFile(fileURLToPath(ui("src/components/ui/test-disabled-input-consumer.tsx")), `
    import { Input } from "./test-disabled-input";
    const normal = <Input />;
    const plain = <Input unstyled />;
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
  assert.equal(source.getVariableDeclaration("buttonVariants"), undefined);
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
    variants: { variant: [], unstyled: [] },
  }), { variants: [], parts: [] });
  assert.ok(!source.getFullText().includes("cva("));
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
