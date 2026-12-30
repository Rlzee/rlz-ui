import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { Project } from "ts-morph";
import type { PresetComponentCustomization } from "@rlzee/registry";
import { UpdateComponent } from "../src/utils/update-component";

test("Creator Code matches actual CLI installation with registry imports retained", async () => {
  const cases: { slug: string; edit: PresetComponentCustomization }[] = [
    { slug: "button", edit: {
      defaultVariants: { variant: "outline" },
      partClasses: { Root: "inline-flex rounded-full" },
    } },
    { slug: "input", edit: {
      variants: { variant: [{ value: "primary", classes: "bg-cyan-500" }, { value: "secondary" }] },
    } },
    { slug: "button", edit: {
      variants: { variant: [], size: [] },
      partClasses: { Root: "inline-flex p-4" },
    } },
  ];
  for (const { slug, edit } of cases) {
    const cwd = process.cwd();
    let generated: { code: string; warnings: string[] };
    try {
      process.chdir(fileURLToPath(new URL("../../../apps/docs", import.meta.url)));
      const { generateComponentSource } = createRequire(import.meta.url)(
        "../../../apps/docs/app/(creator)/preset/features/export/lib/generated-source.server.ts"
      );
      generated = await generateComponentSource(slug, edit);
    } finally {
      process.chdir(cwd);
    }
    const project = new Project({ useInMemoryFileSystem: true });
    const source = project.createSourceFile(`/${slug}.tsx`,
      await readFile(new URL(`../../ui/src/components/ui/${slug}.tsx`, import.meta.url), "utf8"));
    await UpdateComponent({
      sourceFile: source,
      componentId: slug,
      customization: edit,
      config: {
        framework: "next", dirs: { root: "src" }, css: "src/app/globals.css", icons: "lucide",
        aliases: { components: "@rlzee/ui/components", hooks: "@rlzee/ui/hooks", lib: "@rlzee/ui/lib" },
      },
    });
    assert.deepEqual(generated!.warnings, []);
    assert.equal(generated!.code, project.getFileSystem().readFileSync(`/${slug}.tsx`), slug);
  }
});
