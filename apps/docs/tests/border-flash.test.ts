import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("the CLI stylesheet contains no site-only BorderFlash animations", async () => {
  const css = await readFile(
    new URL("../../../packages/ui/src/styles/globals.css", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(css, /rlz-border-/);
});

test("BorderFlash imports its colocated styles without relying on global CSS", async () => {
  const globals = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.doesNotMatch(globals, /border-flash/);
  const component = await readFile(new URL("../components/border-flash/border-flash.tsx", import.meta.url), "utf8");
  assert.match(component, /^import "\.\/border-flash\.css";/m);
  const css = await readFile(new URL("../components/border-flash/border-flash.css", import.meta.url), "utf8");
  for (const name of ["x", "y", "frame", "flash"])
    assert.ok(css.includes(`@keyframes rlz-border-${name}`));
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /animation:\s*none\s*!important/);
});
