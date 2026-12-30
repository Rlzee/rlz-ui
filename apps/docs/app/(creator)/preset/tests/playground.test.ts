import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { foundationCss, themeCss, themeUtilitiesCss } from "@creator/core/lib/preset-css";
import {
  compilePlaygroundCss,
  createPlaygroundCompiler,
  playgroundCandidates,
} from "@creator/features/live-preview/lib/playground-tailwind";
import { GET } from "../preview/styles/route";
import { greyPreset } from "../../../../lib/presets/grey";

test("the canvas compiles draft Tailwind classes, Base utilities and animations from the export", async () => {
  const preset = structuredClone(defaultPreset);
  preset.base.utilities = {
    ...preset.base.utilities,
    "state-focus-ring": "ring-4",
  };
  preset.base.animations = {
    "creator-dialog-popup-enter": {
      value: "creator-dialog-popup-enter 200ms linear both",
      keyframes: { from: { opacity: "0" }, to: { opacity: "1" } },
    },
  };
  const draft = themeUtilitiesCss(preset);
  assert.ok(themeCss(preset).includes(draft));
  assert.match(foundationCss(preset), /\.dark\s*\{/);

  const sources = await (await GET()).json();
  const candidates = playgroundCandidates({
    dialog: {
      partClasses: {
        Popup: "bg-[#132768] data-open:animate-creator-dialog-popup-enter",
      },
    },
    button: {
      variants: { variant: [{ value: "brand", classes: "bg-[#132768]" }] },
    },
  });
  assert.equal(candidates.length, 2);
  const css = await compilePlaygroundCss(sources, draft, candidates);
  assert.match(css, /background-color: #132768/);
  assert.match(
    css,
    /\.focus-visible\\:state-focus-ring\s*\{[\s\S]*?&:focus-visible\s*\{[\s\S]*?4px/
  );
  assert.match(css, /@keyframes creator-dialog-popup-enter/);
  assert.match(css, /animation: var\(--animate-creator-dialog-popup-enter\)/);
  assert.match(
    css,
    /--animate-creator-dialog-popup-enter:\s*creator-dialog-popup-enter 200ms/
  );
});

test("Grey heading utilities compile against the live recommended font variable", async () => {
  const preset = greyPreset;
  const sources = await (await GET()).json();
  const css = await compilePlaygroundCss(
    sources,
    themeUtilitiesCss(preset),
    ["font-heading", "ui-title"]
  );
  assert.match(css, /font-family: var\(--font-heading, var\(--font-sans\)\)/);
});

test("incremental CSS builds retain new candidates and invalidate changed themes", async () => {
  const compile = createPlaygroundCompiler();
  const sources = await (await GET()).json();
  const preset = structuredClone(defaultPreset);
  preset.base.utilities = { ...preset.base.utilities, "state-focus-ring": "ring-4" };
  const first = await compile(sources, themeUtilitiesCss(preset), ["bg-[#123456]"]);
  assert.match(first, /background-color: #123456/);
  const next = await compile(sources, themeUtilitiesCss(preset), ["bg-[#abcdef]"]);
  assert.match(next, /background-color: #abcdef/);
  preset.base.utilities["state-focus-ring"] = "ring-8";
  const changed = await compile(sources, themeUtilitiesCss(preset), ["focus-visible:state-focus-ring"]);
  assert.match(changed, /8px/);
});
