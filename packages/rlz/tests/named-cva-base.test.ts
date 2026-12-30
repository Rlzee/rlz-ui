import assert from "node:assert/strict";
import { test } from "node:test";
import { Project } from "ts-morph";
import { applyPresetPartClasses } from "@rlzee/preset-transform";

function fixture(base: string) {
  return new Project({ useInMemoryFileSystem: true }).createSourceFile("/fixture.tsx", `
    ${base}
    const styles = cva(baseClasses, {
      variants: { variant: { default: "bg-card", success: "bg-success" } },
      defaultVariants: { variant: "default" },
    });
    function Root({ variant, className }) {
      return <div data-slot="fixture" className={cn(styles({ variant }), className)} />;
    }
    const Component = Object.assign(Root, {});
    export { Component, baseClasses as exportedBase };
  `);
}

test("follows named const aliases and preserves the CVA reference and cn declaration", () => {
  const source = fixture('const tokens = cn("rounded-md", "p-4"); const baseClasses = tokens;');
  assert.deepEqual(applyPresetPartClasses(source, "fixture", { Root: "rounded-xl p-8" }), []);
  assert.equal(source.getVariableDeclarationOrThrow("tokens").getInitializerOrThrow().getText(), 'cn("rounded-xl p-8")');
  assert.equal(source.getVariableDeclarationOrThrow("baseClasses").getInitializerOrThrow().getText(), "tokens");
  assert.match(source.getVariableDeclarationOrThrow("styles").getText(), /cva\(baseClasses/);
  assert.match(source.getFullText(), /baseClasses as exportedBase/);
  assert.match(source.getFullText(), /success: "bg-success"/);
});

test("shared named bases are isolated without changing another CVA", () => {
  const source = fixture(`
    const baseClasses = cn("rounded-md", "p-4");
    const otherStyles = cva(baseClasses, { variants: { size: { sm: "p-1" } } });
  `);
  const untouched = source.getVariableDeclarationOrThrow("baseClasses").getText();
  const other = source.getVariableDeclarationOrThrow("otherStyles").getText();
  assert.deepEqual(applyPresetPartClasses(source, "fixture", { Root: "rounded-xl" }), []);
  assert.equal(source.getVariableDeclarationOrThrow("baseClasses").getText(), untouched);
  assert.equal(source.getVariableDeclarationOrThrow("otherStyles").getText(), other);
  assert.equal(source.getVariableDeclarationOrThrow("baseClassesForRoot").getInitializerOrThrow().getText(), 'cn("rounded-xl")');
  assert.match(source.getVariableDeclarationOrThrow("styles").getText(), /cva\(baseClassesForRoot/);
});

test("a shared CVA clones its named base without restyling a sibling part", () => {
  const source = fixture('const baseClasses = cn("rounded-md", "p-4");');
  source.addFunction({
    name: "Sibling",
    parameters: [{ name: "{ variant }" }],
    statements: 'return <div data-slot="sibling" className={styles({ variant })} />;',
  });
  const originalStyles = source.getVariableDeclarationOrThrow("styles").getText();
  assert.deepEqual(applyPresetPartClasses(source, "fixture", { Root: "rounded-xl" }), []);
  assert.equal(source.getVariableDeclarationOrThrow("styles").getText(), originalStyles);
  assert.equal(source.getVariableDeclarationOrThrow("baseClasses").getInitializerOrThrow().getText(), 'cn("rounded-md", "p-4")');
  assert.match(source.getVariableDeclarationOrThrow("stylesForRoot").getText(), /cva\(baseClassesForRoot/);
});

test("named arrays and string literals retain their authored container", () => {
  for (const [original, expected] of [
    ['["rounded-md", "p-4"]', '["rounded-xl"]'],
    ['"rounded-md p-4"', '"rounded-xl"'],
    ['clsx("rounded-md", "p-4")', 'clsx("rounded-xl")'],
  ]) {
    const source = fixture(`const baseClasses = ${original};`);
    assert.deepEqual(applyPresetPartClasses(source, "fixture", { Root: "rounded-xl" }), []);
    assert.equal(source.getVariableDeclarationOrThrow("baseClasses").getInitializerOrThrow().getText(), expected);
    assert.match(source.getVariableDeclarationOrThrow("styles").getText(), /cva\(baseClasses/);
  }
});

test("unproven dynamic or mutable named bases are reported without rewriting behavior", () => {
  for (const original of [
    'const baseClasses = cn("p-4", active && "opacity-50");',
    'let baseClasses = "p-4";',
  ]) {
    const source = fixture(original);
    const before = source.getFullText();
    assert.deepEqual(applyPresetPartClasses(source, "fixture", { Root: "p-8" }), ["Root"]);
    assert.equal(source.getFullText(), before);
  }
});
