import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { Project } from "ts-morph";
import { RegistryPresetSchema } from "@rlz/registry";
import { transformPresetComponent } from "@rlz/preset-transform";
import { UpdateComponent } from "../src/utils/update-component";

const requireFromUi = createRequire(new URL("../../ui/package.json", import.meta.url));
const { cva } = requireFromUi("class-variance-authority");
const { cn } = requireFromUi("cn");

async function fixture(id: string) {
  const project = new Project({ useInMemoryFileSystem: true });
  return project.createSourceFile(`/${id}.tsx`, await readFile(
    new URL(`../../ui/src/components/ui/${id}.tsx`, import.meta.url), "utf8"
  ));
}

test("the CLI installs exported defaults even without any variant class edits", async () => {
  const exported = RegistryPresetSchema.parse(JSON.parse(JSON.stringify({
    id: "fixture", name: "Fixture", type: "preset", version: "1.0.0", path: "preset.json",
    base: { typography: { letterSpacing: 0 }, layout: { spacing: 0.25, radius: 0.5 } },
    colors: [],
    components: { button: { defaultVariants: { variant: "outline", size: "sm" } } },
  })));
  const source = await fixture("button");
  await UpdateComponent({
    sourceFile: source,
    componentId: "button",
    customization: exported.components!.button,
    config: {
      framework: "next", dirs: { root: "src" }, css: "src/app/globals.css",
      aliases: { components: "@/components", hooks: "@/hooks", lib: "@/lib" }, icons: "lucide",
    },
  });
  const saved = source.getProject().getFileSystem().readFileSync("/button.tsx");
  assert.match(saved, /variant: "outline"/);
  assert.match(saved, /size: "sm"/);
  const base = runInNewContext(source.getVariableDeclarationOrThrow("defaultClass").getInitializerOrThrow().getText(), { cn });
  const variants = runInNewContext(source.getVariableDeclarationOrThrow("buttonVariants").getInitializerOrThrow().getText(), { cva, defaultClass: base });
  assert.ok(cn(variants({})).split(/\s+/).includes("bg-secondary"));
  assert.ok(cn(variants({})).split(/\s+/).includes("h-8"));
  assert.ok(cn(variants({ variant: "primary", size: "lg" })).split(/\s+/).includes("bg-primary"));
  assert.ok(cn(variants({ variant: "primary", size: "lg" })).split(/\s+/).includes("h-10"));
});

test("compound component defaults update destructuring, context and CVA defaults together", async () => {
  const source = await fixture("dialog");
  const result = transformPresetComponent(source, "dialog", { defaultVariants: { variant: "bare" } });
  assert.deepEqual(result.variants, []);
  assert.match(source.getFullText(), /variant = "bare"/);
  assert.match(source.getFullText(), /createContext<DialogVariant>\("bare"\)/);
  assert.ok(!source.getFullText().includes('variant = "default"'));
  assert.ok(source.getFullText().includes('"bare-bottom"'), "Other variant branches remain available");
});

test("an added variant can become the installed default", async () => {
  const source = await fixture("button");
  const result = transformPresetComponent(source, "button", {
    variants: {
      variant: [
        ...["primary", "outline", "secondary", "ghost", "link", "destructive"].map((value) => ({ value })),
        { value: "brand", classes: "bg-violet-600" },
      ],
    },
    defaultVariants: { variant: "brand" },
  });
  assert.deepEqual(result.variants, []);
  assert.match(source.getFullText(), /variant: "brand"/);
  assert.ok(source.getFullText().includes("bg-violet-600"));
});

test("an invalid default is reported without writing it into the component", async () => {
  const source = await fixture("button");
  const original = source.getFullText();
  const result = transformPresetComponent(source, "button", { defaultVariants: { variant: "missing" } });
  assert.equal(result.variants.length, 1);
  assert.match(result.variants[0]!, /variant.default/);
  assert.equal(source.getFullText(), original);
});

test("boolean and numeric defaults remain typed and explicit usages stay unchanged", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile("/demo.tsx", `
    import { cva, type VariantProps } from "class-variance-authority";
    const styles = cva("", {
      variants: { blur: { true: "blur-sm", false: "blur-none" }, size: { 1: "p-1", 2: "p-2" } },
      defaultVariants: { blur: true, size: 1 },
    });
    type Props = VariantProps<typeof styles>;
    export function Demo({ blur = true, size = 1 }: Props) {
      return <div data-slot="demo" className={styles({ blur, size })} />;
    }
    const explicit = <Demo blur={true} size={1} />;
  `);
  const result = transformPresetComponent(source, "demo", { defaultVariants: { blur: "false", size: "2" } });
  assert.deepEqual(result.variants, []);
  assert.match(source.getFullText(), /blur = false/);
  assert.match(source.getFullText(), /size = 2/);
  assert.match(source.getFullText(), /blur: false/);
  assert.match(source.getFullText(), /size: 2/);
  assert.match(source.getFullText(), /<Demo blur=\{true\} size=\{1\}/);
});
