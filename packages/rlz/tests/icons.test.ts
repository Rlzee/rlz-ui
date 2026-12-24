import assert from "node:assert/strict";
import { test } from "node:test";
import { Project } from "ts-morph";
import { ComponentIconSchema } from "@rlz/registry";
import { updateIcons } from "@rlz/preset-transform";
import { UpdateComponent } from "../src/utils/update-component";

test("component icons metadata validates semantic names with per-library exports", () => {
  assert.deepEqual(
    ComponentIconSchema.parse({
      name: "search",
      libraries: { lucide: "Search", tabler: "IconSearch" },
    }),
    { name: "search", libraries: { lucide: "Search", tabler: "IconSearch" } }
  );
  assert.equal(
    ComponentIconSchema.safeParse({ name: "search" }).success,
    false
  );
});

test("icon conversion uses component metadata and preserves aliases", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/x-close.tsx",
    `import { X as XIcon } from "lucide-react";\n\nexport function XClose() { return <XIcon className="size-4" />; }\n`
  );

  const warnings = updateIcons({
    sourceFile: source,
    iconLib: "tabler",
    componentId: "x-close",
    icons: [{ name: "close", libraries: { lucide: "X", tabler: "IconX" } }],
  });

  assert.deepEqual(warnings, []);
  assert.match(
    source.getFullText(),
    /import \{ IconX as XIcon \} from "@tabler\/icons-react";/
  );
});

test("missing icon equivalents warn and leave the import unchanged", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/x-close.tsx",
    `import { X as XIcon } from "lucide-react";\n\nexport function XClose() { return <XIcon />; }\n`
  );
  const before = source.getFullText();

  const warnings = updateIcons({
    sourceFile: source,
    iconLib: "tabler",
    componentId: "x-close",
    icons: [{ name: "close", libraries: { lucide: "X" } }],
  });

  assert.equal(warnings.length, 1);
  assert.match(
    warnings[0]!,
    /x-close: Icon "close" has no "tabler" equivalent/
  );
  assert.equal(source.getFullText(), before);
});

test("undeclared icon imports warn instead of being guessed", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/x-close.tsx",
    `import { Search } from "lucide-react";\n\nexport function Example() { return <Search />; }\n`
  );
  const before = source.getFullText();

  const warnings = updateIcons({
    sourceFile: source,
    iconLib: "tabler",
    componentId: "example",
    icons: [{ name: "close", libraries: { lucide: "X", tabler: "IconX" } }],
  });

  assert.equal(warnings.length, 1);
  assert.match(
    warnings[0]!,
    /Icon export "Search" from "lucide-react" is not declared/
  );
  assert.equal(source.getFullText(), before);
});

test("UpdateComponent receives the component's declared icons metadata", async () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/checkbox.tsx",
    `import { Check, Minus } from "lucide-react";\n\nexport function Checkbox() { return <><Check /><Minus /></>; }\n`
  );

  await UpdateComponent({
    sourceFile: source,
    componentId: "checkbox",
    icons: [
      { name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } },
      { name: "minus", libraries: { lucide: "Minus", tabler: "IconMinus" } },
    ],
    config: {
      framework: "next",
      dirs: { root: "src" },
      css: "src/app/globals.css",
      aliases: { components: "@/components", hooks: "@/hooks", lib: "@/lib" },
      icons: "tabler",
    },
  });

  assert.match(
    source.getFullText(),
    /import \{ IconCheck as Check, IconMinus as Minus \} from "@tabler\/icons-react";/
  );
});
