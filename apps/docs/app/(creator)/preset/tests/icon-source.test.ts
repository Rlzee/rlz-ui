import assert from "node:assert/strict";
import { test } from "node:test";
import { generateComponentSource } from "@creator/features/export/lib/generated-source.server";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { POST } from "../preview/source/code/route";

test("generated component source converts declared icons to the selected library", async () => {
  const generated = await generateComponentSource("x-close", undefined, undefined, {
    library: "tabler",
  });
  assert.deepEqual(generated.warnings, []);
  assert.match(
    generated.code,
    /import \{ IconX as XIcon \} from "@tabler\/icons-react";/
  );
  assert.doesNotMatch(generated.code, /from "lucide-react"/);
});

test("generated component source applies verified user overrides", async () => {
  const generated = await generateComponentSource("x-close", undefined, undefined, {
    library: "lucide",
    overrides: { "x-close": { close: { lucide: "Heart" } } },
  });
  assert.deepEqual(generated.warnings, []);
  assert.match(generated.code, /import \{ Heart as XIcon \} from "lucide-react";/);
});

test("generated source renames plain icon imports and their usages directly", async () => {
  const generated = await generateComponentSource("button", undefined, undefined, {
    library: "tabler",
    overrides: { button: { "loader-circle": { tabler: "IconHeart" } } },
  });
  assert.deepEqual(generated.warnings, []);
  assert.match(
    generated.code,
    /import \{ IconHeart \} from "@tabler\/icons-react";/
  );
  assert.match(generated.code, /<IconHeart/);
  assert.doesNotMatch(generated.code, /LoaderCircle|as IconHeart/);
});

test("generated source keeps the original import and warns on a missing override", async () => {
  const generated = await generateComponentSource("x-close", undefined, undefined, {
    library: "tabler",
    overrides: { "x-close": { close: { lucide: "Heart" } } },
  });
  assert.equal(generated.warnings.length, 1);
  assert.match(
    generated.warnings[0]!,
    /x-close: Override for icon "close" has no "tabler" export/
  );
  assert.match(generated.code, /import \{ X as XIcon \} from "lucide-react";/);
  assert.doesNotMatch(generated.code, /@tabler\/icons-react/);
});

test("source preview compiles and reports the icon exports it needs", async () => {
  const bundle = await compileSourcePreview(
    "button",
    {},
    {
      library: "tabler",
      overrides: {
        button: { "loader-circle": { tabler: "IconHeart" } },
      },
    }
  );
  assert.deepEqual(bundle.warnings, []);
  assert.deepEqual(bundle.iconExports?.["@tabler/icons-react"], [
    "IconHeart",
  ]);
  const preview = Object.values(bundle.modules).find((module) =>
    Object.values(module.imports).includes("external:@tabler/icons-react")
  );
  assert.ok(preview);
  assert.match(preview.code, /IconHeart/);
});

test("source preview warns and preserves the import when an override lacks a target", async () => {
  const bundle = await compileSourcePreview(
    "button",
    {},
    {
      library: "tabler",
      overrides: {
        button: { "loader-circle": { lucide: "Accessibility" } },
      },
    }
  );
  assert.equal(bundle.warnings.length, 1);
  assert.match(
    bundle.warnings[0]!,
    /button: Override for icon "loader-circle" has no "tabler" export/
  );
  assert.ok(bundle.iconExports?.["lucide-react"]?.includes("LoaderCircle"));
  assert.equal(bundle.iconExports?.["@tabler/icons-react"], undefined);
  const preview = Object.values(bundle.modules).find((module) =>
    Object.values(module.imports).includes("external:lucide-react")
  );
  assert.ok(preview);
});

test("the source code endpoint accepts an icon configuration and rejects invalid ones", async () => {
  const request = (icons: unknown) =>
    new Request("http://localhost:3000/preset/preview/source/code", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({
        slug: "x-close",
        edits: {},
        icons,
      }),
    });

  const response = await POST(
    request({ library: "tabler", overrides: { "x-close": { close: { tabler: "IconHeart" } } } })
  );
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.match(data.code, /import \{ IconHeart as XIcon \} from "@tabler\/icons-react";/);

  assert.equal((await POST(request({ library: "fontawesome" }))).status, 400);
  assert.equal(
    (
      await POST(
        request({
          library: "lucide",
          overrides: { "x-close": { close: { lucide: "" } } },
        })
      )
    ).status,
    400
  );
});
