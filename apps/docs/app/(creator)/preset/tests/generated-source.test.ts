import assert from "node:assert/strict";
import { test } from "node:test";
import { generateComponentSource } from "@creator/features/export/lib/generated-source.server";
import { POST } from "../preview/source/code/route";

test("generated code is the transformed registry source without canvas instrumentation", async () => {
  const generated = await generateComponentSource("button", {
    defaultVariants: { variant: "outline" },
    partClasses: { Root: "inline-flex rounded-full" },
  });
  assert.equal(generated.fileName, "button.tsx");
  assert.equal(generated.path, "components/ui/button.tsx");
  assert.deepEqual(generated.warnings, []);
  assert.match(generated.code, /variant: "outline"/);
  assert.match(generated.code, /const defaultClass = cn\("inline-flex rounded-full"\)/);
  assert.match(generated.code, /export\s*\{/);
  assert.ok(!generated.code.includes("__rlzPreview"));
});

test("generated source exposes conditional edits and variant-free output", async () => {
  const conditional = await generateComponentSource("input", {
    variants: { variant: [{ value: "primary", classes: "bg-cyan-500" }, { value: "secondary" }] },
  });
  assert.match(conditional.code, /primary: "bg-cyan-500"/);
  const plain = await generateComponentSource("button", {
    variants: { variant: [], size: [] },
    partClasses: { Root: "inline-flex rounded-full" },
  });
  assert.ok(!plain.code.includes("cva("));
  assert.ok(plain.code.includes("rounded-full"));
});

test("unapplied changes are reported alongside the actual output", async () => {
  const result = await generateComponentSource("button", {
    defaultVariants: { variant: "does-not-exist" },
  });
  assert.ok(result.warnings.some((warning) => warning.includes("variant.default")));
  assert.match(result.code, /variant: "primary"/);
});

test("generated code removes an Input axis from its public API and dependent fields", async () => {
  const edits = { input: { variants: { variant: [] }, partClasses: { Root: "border px-3 bg-background" } } };
  const input = await generateComponentSource("input", edits.input, edits);
  assert.deepEqual(input.warnings, []);
  assert.doesNotMatch(input.code, /cva\(|variant\?:|data-variant=/);
  assert.match(input.code, /inputVariants/);
  const response = await POST(request({ slug: "combobox", edits }));
  assert.equal(response.status, 200);
  const generated = await response.json();
  assert.deepEqual(generated.warnings, []);
  assert.doesNotMatch(generated.code, /InputProps\["variant"\]|<Input variant=/);
});

function request(body: unknown, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/preset/preview/source/code", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("the source endpoint only accepts bounded data for registered components", async () => {
  assert.equal((await POST(request({ slug: "button", edits: {} }, "http://other.example"))).status, 403);
  for (const slug of ["../package.json", "__proto__", "constructor", null]) {
    assert.equal((await POST(request({ slug, edits: {} }))).status, 400);
    await assert.rejects(() => generateComponentSource(slug as string));
  }
  assert.equal((await POST(request({ slug: "button", edits: { button: { variants: "code" } } }))).status, 400);
  assert.equal((await POST(request({ slug: "button", edits: {}, extra: "x".repeat(256_000) }))).status, 413);
  const response = await POST(request({ slug: "button", edits: {} }));
  assert.equal(response.status, 200);
  assert.match((await response.json()).code, /const buttonVariants = cva/);
});
