import assert from "node:assert/strict";
import { test } from "node:test";
import { Project } from "ts-morph";
import { transformPresetComponent } from "@rlzee/preset-transform";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";
import { previewSelection } from "@creator/features/live-preview/lib/source-preview/selection";
import { currentVariantAxes } from "@creator/core/lib/component-edits";
import { capabilitiesOf, partsOf } from "@rlzee/ui/registry/resolve-capabilities";
import { sourcePreviewComponents } from "@creator/features/live-preview/lib/source-preview/catalog";
import { readFileSync } from "node:fs";
import { generateComponentSource } from "@creator/features/export/lib/generated-source.server";

function fixture(type = "VariantProps<typeof badgeVariants>", extra = "") {
  return new Project({ useInMemoryFileSystem: true }).createSourceFile(
    "badge.tsx",
    `
    const badgeVariants = cva("inline-flex", {
      variants: { variant: { primary: "bg-primary" } },
      defaultVariants: { variant: "primary" },
    });
    function Badge({ className, variant, ...props }: ${type}) {
      ${extra}
      const defaultProps = {
        "data-slot": "badge",
        className: cn(badgeVariants({ className, variant })),
      };
      return useRender({ props: mergeProps(defaultProps, props) });
    }
  `
  );
}

const customization = {
  variants: {
    size: [
      { value: "sm", classes: "h-4" },
      { value: "lg", classes: "h-6" },
    ],
  },
  defaultVariants: { size: "sm" },
};

test("a preset adds an inferred CVA axis and consumes its prop before forwarding DOM props", () => {
  const source = fixture();
  assert.deepEqual(transformPresetComponent(source, "badge", customization), {
    parts: [],
    variants: [],
  });
  const text = source.getFullText();
  assert.match(text, /"size": __preset_size, \.\.\.props/);
  assert.match(text, /"size": __preset_size\s*}/);
  assert.match(text, /sm:\s*"h-4"/);
  assert.match(text, /lg:\s*"h-6"/);
  assert.match(text, /"size":\s*"sm"/);
  assert.match(text, /variant: "primary"/);
  assert.deepEqual(transformPresetComponent(source, "badge", customization), {
    parts: [],
    variants: [],
  });
});

test("new axes do not guess handwritten types or ambiguous CVA ownership", () => {
  for (const source of [
    fixture("{ className?: string; variant?: string }"),
    fixture(
      undefined,
      'const duplicate = badgeVariants({ variant: "primary" });'
    ),
  ]) {
    const before = source.getFullText();
    assert.ok(
      transformPresetComponent(
        source,
        "badge",
        customization
      ).variants.includes("size")
    );
    assert.equal(source.getFullText(), before);
  }
});

test("invalid new axes and values leave the source untouched", () => {
  for (const [axis, value] of [
    ["__proto__", "sm"],
    ["size", "false"],
  ]) {
    const source = fixture();
    const before = source.getFullText();
    const result = transformPresetComponent(source, "badge", {
      variants: { [axis!]: [{ value: value!, classes: "h-4" }] },
    });
    assert.deepEqual(result.variants, [axis]);
    assert.equal(source.getFullText(), before);
  }
});

test("Badge renders every added size as a live scenario without leaking size to the DOM", async () => {
  const sizes = { compact: "h-5 px-1", roomy: "h-8 px-4" };
  const badge = {
    variants: {
      size: Object.entries(sizes).map(([value, classes]) => ({ value, classes })),
    },
    defaultVariants: { size: "compact" },
  };
  const bundle = await compileSourcePreview("badge", { badge });
  assert.deepEqual(bundle.warnings, []);
  assert.equal(bundle.previewWarning, undefined);
  const runtime = new SourcePreviewRuntime();
  const loaded = runtime.load(bundle, sourcePreviewExternals(bundle));
  runtime.setSelection(previewSelection("badge", badge));
  for (const [size, classes] of Object.entries(sizes)) {
    const scenario = loaded.scenarios.find(
      ({ id }) => id === `variant-size-${size}`
    );
    assert.ok(scenario?.Component, size);
    const markup = renderToStaticMarkup(
      React.createElement(scenario.Component)
    );
    for (const token of classes.split(" "))
      assert.ok(markup.includes(token), `${size}: ${token}`);
    assert.doesNotMatch(markup, /\ssize=/);
  }
});

test("components without native variants offer an empty variant axis without changing preview defaults", () => {
  for (const slug of ["card", "separator", "checkbox"]) {
    assert.ok(
      currentVariantAxes(capabilitiesOf(slug)).some(
        ({ name }) => name === "variant"
      ),
      slug
    );
    assert.equal(previewSelection(slug).variant, undefined, slug);
  }
});

test("ordinary components gain real variant classes in exported source and live scenarios", async () => {
  for (const slug of ["card", "separator", "checkbox"]) {
    const edit = {
      variants: {
        variant: [
          { value: "default", classes: "" },
          { value: "brand", classes: "bg-[#123abc]" },
        ],
      },
      defaultVariants: { variant: "default" },
    };
    const bundle = await compileSourcePreview(slug, { [slug]: edit });
    assert.deepEqual(bundle.warnings, [], slug);
    assert.equal(bundle.previewWarning, undefined, slug);
    const runtime = new SourcePreviewRuntime();
    const loaded = runtime.load(bundle, sourcePreviewExternals(bundle));
    runtime.setSelection(previewSelection(slug, edit));
    const branded = loaded.scenarios.find(
      ({ id }) => id === "variant-variant-brand"
    );
    const plain = loaded.scenarios.find(
      ({ id }) => id === "variant-variant-default"
    );
    assert.ok(branded?.Component, slug);
    assert.ok(plain?.Component, slug);
    const markup = renderToStaticMarkup(React.createElement(branded.Component));
    assert.ok(markup.includes("bg-[#123abc]"), slug);
    assert.doesNotMatch(markup, /\svariant=/);
    assert.ok(
      !renderToStaticMarkup(React.createElement(plain.Component)).includes(
        "bg-[#123abc]"
      ),
      slug
    );
  }
});

test("custom variants on ordinary components export typed CVAs and can be removed completely", async () => {
  for (const slug of ["card", "checkbox", "separator"]) {
    const customized = await generateComponentSource(slug, {
      variants: { variant: [{ value: "brand", classes: "bg-[#123abc]" }] },
      defaultVariants: { variant: "brand" },
    });
    assert.deepEqual(customized.warnings, [], slug);
    assert.match(customized.code, /VariantProps<typeof presetRootVariants>/);
    assert.ok(customized.code.includes("bg-[#123abc]"), slug);
    const restored = await generateComponentSource(slug, {
      variants: { variant: [] },
    });
    assert.deepEqual(restored.warnings, [], slug);
    assert.doesNotMatch(restored.code, /presetRootVariants|__preset_variant/);
  }
});

test("new compound variants can style individual parts without replacing their base classes", async () => {
  const bundle = await compileSourcePreview("card", {
    card: {
      variants: {
        variant: [
          {
            value: "brand",
            partClasses: { Root: "border-4", Header: "bg-[#123abc]" },
          },
        ],
      },
      defaultVariants: { variant: "brand" },
    },
  });
  assert.deepEqual(bundle.warnings, []);
  const runtime = new SourcePreviewRuntime();
  const loaded = runtime.load(bundle, sourcePreviewExternals(bundle));
  const scenario = loaded.scenarios.find(
    ({ id }) => id === "variant-variant-brand"
  );
  assert.ok(scenario?.Component);
  const markup = renderToStaticMarkup(React.createElement(scenario.Component));
  assert.ok(markup.includes("border-4"));
  assert.ok(markup.includes("bg-[#123abc]"));
  assert.ok(markup.includes("px-6"));
});

test("every registry component with editable parts can introduce a variant axis", () => {
  const failures: string[] = [];
  for (const [slug, component] of Object.entries(sourcePreviewComponents)) {
    if (
      !partsOf(slug).some((part) => part.classes.trim()) ||
      capabilitiesOf(slug)?.variants?.some(({ name }) => name === "variant")
    )
      continue;
    const source = new Project({
      useInMemoryFileSystem: true,
    }).createSourceFile(
      `${slug}.tsx`,
      readFileSync(
        new URL(
          `../../../../../../packages/ui/src/${component.path}`,
          import.meta.url
        ),
        "utf8"
      )
    );
    const result = transformPresetComponent(source, slug, {
      variants: { variant: [{ value: "brand", classes: "bg-[#123abc]" }] },
      defaultVariants: { variant: "brand" },
    });
    if (result.variants.length)
      failures.push(`${slug}: ${result.variants.join(", ")}`);
  }
  assert.deepEqual(failures, []);
});
