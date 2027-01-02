import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { getFontByFamily } from "@rlzee/fonts";
import { addNextFonts } from "../src/fonts/next";

test("next fonts only request styles supported by the installed Next version", async (t) => {
  const cwd = await mkdtemp(path.join(tmpdir(), "rlz-next-fonts-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));

  const fontDataDir = path.join(
    cwd,
    "node_modules/next/dist/compiled/@next/font/dist/google"
  );
  await mkdir(fontDataDir, { recursive: true });
  await writeFile(
    path.join(cwd, "node_modules/next/package.json"),
    JSON.stringify({ name: "next", version: "0.0.0" })
  );
  await writeFile(
    path.join(fontDataDir, "font-data.json"),
    JSON.stringify({
      Inter: { styles: ["normal", "italic"] },
      "Geist Mono": { styles: ["normal"] },
    })
  );
  await writeFile(
    path.join(cwd, "rlz.config.json"),
    JSON.stringify({
      framework: "next",
      dirs: { root: "." },
      css: "app/globals.css",
      aliases: {
        components: "@/components",
        hooks: "@/hooks",
        lib: "@/lib",
      },
      icons: "tabler",
    })
  );

  const inter = getFontByFamily("Inter");
  const geistMono = getFontByFamily("Geist Mono");
  assert.ok(inter);
  assert.ok(geistMono);

  await addNextFonts({
    cwd,
    fontSans: inter,
    fontHeading: inter,
    fontMono: geistMono,
  });

  const content = await readFile(
    path.join(cwd, "app/fonts/fonts.ts"),
    "utf8"
  );
  const monoBlock = content.slice(content.indexOf("export const monoFont"));

  assert.match(content, /style: \["normal","italic"\]/);
  assert.doesNotMatch(monoBlock, /style:/);
});
