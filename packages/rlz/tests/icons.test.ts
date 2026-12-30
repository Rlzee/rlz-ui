import assert from "node:assert/strict";
import { test } from "node:test";
import { Project } from "ts-morph";
import {
  ComponentIconSchema,
  ComponentIconsSchema,
  IconConfigSchema,
  IconLibrariesSchema,
  convertIconExport,
  equivalentCatalogIcon,
  isKnownIconExport,
  missingIconLibraryWarnings,
} from "@rlzee/registry";
import { updateIcons } from "@rlzee/preset-transform";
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

test("component icons metadata enforces unique semantic names, exports and libraries", () => {
  assert.equal(
    ComponentIconsSchema.safeParse([
      { name: "close", libraries: { lucide: "X" } },
      { name: "close", libraries: { lucide: "Plus" } },
    ]).success,
    false
  );
  assert.equal(
    ComponentIconsSchema.safeParse([
      { name: "close", libraries: { lucide: "X" } },
      { name: "dismiss", libraries: { lucide: "X" } },
    ]).success,
    false
  );
  assert.equal(
    ComponentIconsSchema.safeParse([
      { name: "close", libraries: { lucide: "X", tabler: "IconX" } },
      { name: "dismiss", libraries: { tabler: "IconX" } },
    ]).success,
    false
  );
  assert.equal(
    ComponentIconsSchema.safeParse([
      { name: "close", libraries: { svelte: "X" } },
    ]).success,
    false
  );
  for (const invalid of [
    { name: " ", libraries: { lucide: "X" } },
    { name: "close", libraries: { lucide: " " } },
    { name: "close", libraries: {} },
  ])
    assert.equal(ComponentIconsSchema.safeParse([invalid]).success, false);
  assert.equal(IconLibrariesSchema.safeParse({}).success, false);
  assert.equal(
    IconLibrariesSchema.safeParse({ lucide: "X", unknown: "X" }).success,
    false
  );
  assert.equal(
    IconConfigSchema.safeParse({
      library: "tabler",
      overrides: {
        button: { "loader-circle": { tabler: "IconLoader" } },
      },
    }).success,
    true
  );
  assert.equal(IconConfigSchema.safeParse({ library: "fontawesome" }).success, false);
  assert.equal(
    IconConfigSchema.safeParse({
      library: "lucide",
      overrides: { button: { "loader-circle": { lucide: "" } } },
    }).success,
    false
  );
});

test("a multi-icon import is converted atomically when one icon has no equivalent", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/checkbox.tsx",
    `import { Check, Minus } from "lucide-react";\n\nexport function Checkbox() { return <><Check /><Minus /></>; }\n`
  );
  const before = source.getFullText();
  const warnings = updateIcons({
    sourceFile: source,
    iconLib: "tabler",
    componentId: "checkbox",
    icons: [
      { name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } },
      { name: "minus", libraries: { lucide: "Minus" } },
    ],
  });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /checkbox: Icon "minus" has no "tabler" equivalent/);
  assert.equal(source.getFullText(), before);

  const complete = updateIcons({
    sourceFile: source,
    iconLib: "tabler",
    componentId: "checkbox",
    icons: [
      { name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } },
      { name: "minus", libraries: { lucide: "Minus", tabler: "IconMinus" } },
    ],
  });
  assert.deepEqual(complete, []);
  assert.match(
    source.getFullText(),
    /import \{ IconCheck, IconMinus \} from "@tabler\/icons-react";/
  );
  assert.match(
    source.getFullText(),
    /return <><IconCheck \/><IconMinus \/><\/>;/
  );
});

test("undeclared specifiers leave the whole import intact", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/mixed.tsx",
    `import { Check, Sparkles } from "lucide-react";\n\nexport function Mixed() { return <><Check /><Sparkles /></>; }\n`
  );
  const before = source.getFullText();
  const warnings = updateIcons({
    sourceFile: source,
    iconLib: "tabler",
    componentId: "mixed",
    icons: [{ name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } }],
  });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /Icon export "Sparkles" from "lucide-react" is not declared/);
  assert.equal(source.getFullText(), before);
});

test("type-only imports stay untouched, mixed type imports warn and stay intact", () => {
  const pureType = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/types.tsx",
    `import type { LucideIcon } from "lucide-react";\nexport type Icon = LucideIcon;\n`
  );
  const pureBefore = pureType.getFullText();
  assert.deepEqual(
    updateIcons({
      sourceFile: pureType,
      iconLib: "tabler",
      icons: [{ name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } }],
    }),
    []
  );
  assert.equal(pureType.getFullText(), pureBefore);

  for (const code of [
    `import { type LucideIcon, Check } from "lucide-react";\nexport { Check };`,
    `import type { LucideIcon } from "lucide-react";\nimport { Check } from "lucide-react";\nexport { Check };`,
  ]) {
    const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
      "/mixed.tsx",
      code
    );
    const before = source.getFullText();
    const warnings = updateIcons({
      sourceFile: source,
      iconLib: "tabler",
      icons: [{ name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } }],
    });
    if (code.includes("type LucideIcon, Check")) {
      assert.equal(warnings.length, 1);
      assert.match(warnings[0]!, /mixes type-only and value imports/);
      assert.equal(source.getFullText(), before);
    } else {
      assert.deepEqual(warnings, []);
      assert.match(source.getFullText(), /import type \{ LucideIcon \} from "lucide-react";/);
      assert.match(
        source.getFullText(),
        /import \{ IconCheck as Check \} from "@tabler\/icons-react";/
      );
    }
  }
});

test("default, namespace and side-effect imports report an explicit warning", () => {
  for (const [code, pattern] of [
    [`import Icons from "lucide-react";\nexport { Icons };`, /default|namespace|only named icon imports/],
    [`import * as Icons from "lucide-react";\nexport { Icons };`, /only named icon imports/],
    [`import "lucide-react";\nexport const x = 1;`, /side-effect import/],
  ] as const) {
    const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
      "/unsupported.tsx",
      code
    );
    const before = source.getFullText();
    const warnings = updateIcons({
      sourceFile: source,
      iconLib: "tabler",
      icons: [{ name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } }],
    });
    assert.equal(warnings.length, 1);
    assert.match(warnings[0]!, pattern);
    assert.equal(source.getFullText(), before);
  }
});

test("same-library overrides rewrite plain imports in place", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/x-close.tsx",
    `import { X } from "lucide-react";\nexport function Close() { return <X />; }\n`
  );
  assert.deepEqual(
    updateIcons({
      sourceFile: source,
      iconLib: "lucide",
      icons: [{ name: "close", libraries: { lucide: "X", tabler: "IconX" } }],
    }),
    []
  );
  assert.match(source.getFullText(), /import \{ X \} from "lucide-react";/);

  assert.deepEqual(
    updateIcons({
      sourceFile: source,
      iconLib: "lucide",
      icons: [{ name: "close", libraries: { lucide: "X", tabler: "IconX" } }],
      overrides: { close: { lucide: "Heart" } },
    }),
    []
  );
  assert.match(
    source.getFullText(),
    /import \{ Heart \} from "lucide-react";/
  );
  assert.match(source.getFullText(), /return <Heart \/>;/);
});

test("plain imports rename the import and every usage directly", () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/button.tsx",
    `import { LoaderCircle } from "lucide-react";\nconst Spinner = LoaderCircle;\nexport function Button() { return <><LoaderCircle className="size-4" /><Spinner /></>; }\n`
  );
  assert.deepEqual(
    updateIcons({
      sourceFile: source,
      iconLib: "tabler",
      icons: [
        {
          name: "loader-circle",
          libraries: { lucide: "LoaderCircle", tabler: "IconLoader" },
        },
      ],
      overrides: { "loader-circle": { tabler: "IconHeart" } },
    }),
    []
  );
  const code = source.getFullText();
  assert.match(code, /import \{ IconHeart \} from "@tabler\/icons-react";/);
  assert.match(code, /const Spinner = IconHeart;/);
  assert.match(code, /<IconHeart className="size-4" \/><Spinner \/>/);
  assert.doesNotMatch(code, /LoaderCircle|\bas\b/);
});

test("plain imports fall back to an alias when direct renaming is unsafe", () => {
  const cases = [
    [
      `import { LoaderCircle } from "lucide-react";\nconst IconHeart = 1;\nexport function Button() { return <LoaderCircle />; }\n`,
      /import \{ IconHeart as LoaderCircle \} from "@tabler\/icons-react";/,
      /return <LoaderCircle \/>;/,
    ],
    [
      `import { LoaderCircle } from "lucide-react";\nexport { LoaderCircle };\n`,
      /import \{ IconHeart as LoaderCircle \} from "@tabler\/icons-react";/,
      /export \{ LoaderCircle \};/,
    ],
    [
      `import { LoaderCircle } from "lucide-react";\nconst sizes = { LoaderCircle };\nexport const x = sizes;\n`,
      /import \{ IconHeart as LoaderCircle \} from "@tabler\/icons-react";/,
      /const sizes = \{ LoaderCircle \};/,
    ],
  ] as const;
  for (const [code, importPattern, usagePattern] of cases) {
    const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
      "/button.tsx",
      code
    );
    assert.deepEqual(
      updateIcons({
        sourceFile: source,
        iconLib: "tabler",
        icons: [
          {
            name: "loader-circle",
            libraries: { lucide: "LoaderCircle", tabler: "IconLoader" },
          },
        ],
        overrides: { "loader-circle": { tabler: "IconHeart" } },
      }),
      []
    );
    assert.match(source.getFullText(), importPattern);
    assert.match(source.getFullText(), usagePattern);
  }
});

test("override target missing, unknown export or unknown library leaves the source alone", () => {
  const icons = [
    { name: "check", libraries: { lucide: "Check", tabler: "IconCheck" } },
  ];
  const cases = [
    {
      options: { overrides: { check: { lucide: "Heart" } } },
      pattern: /Override for icon "check" has no "tabler" export/,
    },
    {
      options: { overrides: { check: { tabler: "IconNotARealIcon" } } },
      pattern: /uses unknown "tabler" export "IconNotARealIcon"/,
    },
    {
      options: {},
      iconLib: "unknown",
      pattern: /Unknown icon library "unknown"/,
    },
  ];
  for (const testCase of cases) {
    const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
      "/checkbox.tsx",
      `import { Check } from "lucide-react";\nexport const C = () => <Check />;\n`
    );
    const before = source.getFullText();
    const warnings = updateIcons({
      sourceFile: source,
      iconLib: testCase.iconLib ?? "tabler",
      ...testCase.options,
      icons,
    });
    assert.ok(warnings.some((warning) => testCase.pattern.test(warning)), String(warnings));
    assert.equal(source.getFullText(), before);
  }
});

test("missing Icon metadata is reported without inventing a mapping", () => {
  const warnings = missingIconLibraryWarnings("tabler", {
    widget: [
      { name: "close", libraries: { lucide: "X", tabler: "IconX" } },
      { name: "custom", libraries: { lucide: "Accessibility" } },
    ],
  });
  assert.equal(warnings.length, 1);
  assert.match(
    warnings[0]!,
    /widget: icon "custom" has no "tabler" equivalent; its original import is preserved\./
  );
});

test("resolved aliases outside the metadata pairs use verified catalog equivalents only", () => {
  assert.equal(convertIconExport("Heart", "lucide", "tabler"), "IconHeart");
  assert.equal(
    convertIconExport("CircleAlert", "lucide", "tabler", {
      libraries: { lucide: "CircleAlert", tabler: "IconAlertCircle" },
    }),
    "IconAlertCircle"
  );
  assert.equal(equivalentCatalogIcon("lucide", "Accessibility", "tabler"), undefined);
  assert.equal(isKnownIconExport("tabler", "IconHeart"), true);
  assert.equal(isKnownIconExport("lucide", "IconHeart"), false);
});

test("UpdateComponent receives overrides for the selected icon library", async () => {
  const source = new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "/x-close.tsx",
    `import { X as XIcon } from "lucide-react";\nexport function XClose() { return <XIcon />; }\n`
  );
  await UpdateComponent({
    sourceFile: source,
    componentId: "x-close",
    icons: [{ name: "close", libraries: { lucide: "X", tabler: "IconX" } }],
    iconOverrides: { close: { tabler: "IconHeart" } },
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
    /import \{ IconHeart as XIcon \} from "@tabler\/icons-react";/
  );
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
    /import \{ IconCheck, IconMinus \} from "@tabler\/icons-react";/
  );
  assert.match(
    source.getFullText(),
    /return <><IconCheck \/><IconMinus \/><\/>;/
  );
});
