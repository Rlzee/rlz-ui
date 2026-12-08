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
const buttonBase = "inline-flex items-center rounded-none";
const buttonSizes = { default: "h-8 px-3", compact: "h-6 px-2" };
const buttonVariants = {
  default: "bg-primary text-primary-foreground",
  outline: "border bg-background text-foreground",
};
const buttonCustomization = {
  partClasses: { Root: buttonBase },
  defaultVariants: { variant: "default", size: "default" },
  variants: {
    size: Object.entries(buttonSizes).map(([value, classes]) => ({ value, classes })),
    variant: Object.entries(buttonVariants).map(([value, classes]) => ({ value, classes })),
  },
};

async function fixture(id: string) {
  const project = new Project({ useInMemoryFileSystem: true });
  return project.createSourceFile(`/${id}.tsx`, await readFile(
    new URL(`../../ui/src/components/ui/${id}.tsx`, import.meta.url), "utf8"
  ));
}

test("the CLI installs the exact exported Button CVA rather than a part-class approximation", async () => {
  const exported = RegistryPresetSchema.parse({
    id: "fixture", name: "Fixture", type: "preset", version: "1.0.0", path: "preset.json",
    base: { typography: { letterSpacing: 0 }, layout: { spacing: 0.25, radius: 0.625 } },
    colors: [],
    components: { button: JSON.parse(JSON.stringify(buttonCustomization)) },
  });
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
  const expression = source.getVariableDeclarationOrThrow("buttonVariants").getInitializerOrThrow().getText();
  const defaultClass = runInNewContext(source.getVariableDeclarationOrThrow("defaultClass").getInitializerOrThrow().getText(), { cn });
  let actualBase: unknown;
  let actualOptions: any;
  runInNewContext(expression, {
    defaultClass,
    cva: (base: unknown, options: unknown) => { actualBase = base; actualOptions = JSON.parse(JSON.stringify(options)); },
  });
  assert.equal(actualBase, buttonBase);
  assert.deepEqual(actualOptions, {
    defaultVariants: { variant: "default", size: "default" },
    variants: { variant: buttonVariants, size: buttonSizes },
  });
  const installed = runInNewContext(expression, { cva, defaultClass });
  const expected = cva(buttonBase, {
    defaultVariants: { variant: "default", size: "default" },
    variants: { variant: buttonVariants, size: buttonSizes },
  });
  for (const variant of Object.keys(buttonVariants)) {
    for (const size of Object.keys(buttonSizes)) {
      // Check the generated CVA itself, not just Tailwind-merged approximations.
      assert.deepEqual(new Set(installed({ variant, size }).split(/\s+/)), new Set(expected({ variant, size }).split(/\s+/)));
    }
  }
  assert.equal(cn(installed({})), cn(expected({})));
  assert.match(source.getFullText(), /data-slot="button-loading-indicator"/);
  assert.ok(source.getProject().getFileSystem().readFileSync("/button.tsx").includes(buttonBase));
});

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

test("legacy baseClasses use the same CVA placement as ordinary partClasses", async () => {
  const legacy = await fixture("button");
  const current = await fixture("button");
  assert.deepEqual(transformPresetComponent(legacy, "button", {
    baseClasses: { Root: "rounded-full bg-red-500" },
  }), { variants: [], parts: [] });
  assert.deepEqual(transformPresetComponent(current, "button", {
    partClasses: { Root: "rounded-full bg-red-500" },
  }), { variants: [], parts: [] });
  assert.equal(legacy.getFullText(), current.getFullText());
  const defaultClass = runInNewContext(current.getVariableDeclarationOrThrow("defaultClass").getInitializerOrThrow().getText(), { cn });
  const installed = runInNewContext(current.getVariableDeclarationOrThrow("buttonVariants").getInitializerOrThrow().getText(), { cva, defaultClass });
  assert.ok(cn(installed({ variant: "primary" })).split(/\s+/).includes("bg-primary"));
  assert.ok(!cn(installed({ variant: "primary" })).split(/\s+/).includes("bg-red-500"));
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
