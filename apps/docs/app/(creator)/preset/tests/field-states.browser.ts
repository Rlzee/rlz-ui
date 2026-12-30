import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import { compileSourcePreview } from "@creator/features/live-preview/lib/source-preview/compile.server";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "./helpers/source-preview-externals";
import { themeCss } from "@creator/core/lib/preset-css";
import { GET } from "../preview/styles/route";

test("field styles remain consistent across variants, groups and popup states", { timeout: 120_000 }, async () => {
  const slugs = ["input", "textarea", "input-group", "autocomplete", "combobox", "command", "menu"];
  const bundles = [];
  for (const slug of slugs) bundles.push(await compileSourcePreview(slug, {
    input: { variants: { variant: [
      { value: "primary" }, { value: "secondary" }, { value: "ghost" },
      { value: "brand", classes: "bg-cyan-100" },
    ] } },
  }));
  const bundle = bundles[0]!;
  bundle.modules = Object.assign({}, ...bundles.map((entry) => entry.modules));
  bundle.contexts = Object.assign({}, ...bundles.map((entry) => entry.contexts));
  bundle.resources = Object.assign({}, ...bundles.map((entry) => entry.resources));
  bundle.preview = bundle.example = "field-state-fixture";
  bundle.examples = bundle.scenarios = [];
  const cases = ["Input", "Textarea", "WrappedInput", "WrappedTextarea", "Autocomplete", "Combobox", "ComboboxField", "Command", "Menu"].flatMap((kind) =>
    ["primary", "secondary", "ghost", "brand"].flatMap((variant) =>
      [false, true].flatMap((grouped) =>
        (["Autocomplete", "ComboboxField", "Command", "Menu"].includes(kind) ? [false, true] : [false]).map((clearable) => ({
          id: `${kind}-${variant}-${grouped ? "group" : "alone"}-${clearable ? "clear" : "plain"}`,
          kind, variant, grouped, clearable,
        }))
      )
    )
  ).flatMap((entry) => entry.kind === "ComboboxField" ? [
    { ...entry, compact: false },
    { ...entry, id: `${entry.id}-compact`, compact: true },
  ] : [{ ...entry, compact: false }]);
  bundle.modules[bundle.preview] = {
    imports: {
      react: "external:react",
      ...Object.fromEntries(slugs.map((slug) => [slug, `components/ui/${slug}.tsx`])),
    },
    code: `
      const React = require("react");
      const {Input} = require("input");
      const {Textarea} = require("textarea");
      const {InputGroup} = require("input-group");
      const {Autocomplete} = require("autocomplete");
      const {Combobox} = require("combobox");
      const {Command} = require("command");
      const {Menu} = require("menu");
      const components = {Input, Textarea, WrappedInput: Input, WrappedTextarea: Textarea, Autocomplete, Combobox, ComboboxField: Combobox, Command, Menu};
      exports.default = function Fixture() {
        return React.createElement("main", null,
          React.createElement(Input, {"aria-label": "class-overrides", className: "px-5 shadow-none"}),
          ${JSON.stringify(cases)}.map(entry => {
          const Component = components[entry.kind];
           const props = {variant: entry.variant, "aria-label": entry.id, placeholder: "Example"};
           if (entry.compact) props.className = "[&>input]:h-7";
          if (entry.clearable) props.clearable = true;
           let field = React.createElement(entry.kind === "ComboboxField" ? Component.Field : Component.Input || Component, props);
           if (entry.kind.startsWith("Wrapped")) field = React.createElement("div", null, React.createElement("div", null, field));
          if (entry.grouped) field = React.createElement(InputGroup, {
            variant: entry.variant, style: {width: 240}
          }, React.createElement(InputGroup.Addon, null, "Label"), field);
           if (Component.Input) field = React.createElement(Component,
             entry.kind === "ComboboxField" ? {defaultValue: "Example"} : null, field);
          return React.createElement("section", {"data-case": entry.id, key: entry.id}, field);
        }));
      };
    `,
  };
  const loaded = new SourcePreviewRuntime().load(bundle, sourcePreviewExternals(bundle));
  const html = renderToStaticMarkup(React.createElement(loaded.preview));
  const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ??
      (process.platform === "win32" && existsSync(edge) ? edge : undefined),
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html);
    const candidates = await page.locator("[class]").evaluateAll((elements) =>
      [...new Set(elements.flatMap((element) => [...element.classList]))]
    );
    const sources = await (await GET()).json();
    const { compile } = await import("tailwindcss");
    const compiler = await compile(`@import "@rlzee/ui/globals.css";\n${themeCss(defaultPreset)}`, {
      async loadStylesheet(id) {
        assert.ok(Object.hasOwn(sources, id), id);
        return { path: id, content: sources[id], base: "/" };
      },
    });
    const css = compiler.build(candidates);
    await page.addStyleTag({ content: css + "\nsection { margin-bottom: 12px; } * { transition: none !important; }" });
    assert.equal(await page.locator('[aria-label="class-overrides"]').evaluate((element) =>
      getComputedStyle(element).paddingLeft
    ), "20px", "className overrides shared padding");
    const failures: string[] = [];
    for (const dark of [false, true]) {
      await page.evaluate((value) => document.documentElement.classList.toggle("dark", value), dark);
      for (const entry of cases) {
        const field = page.locator(`[data-case="${entry.id}"]`).locator("input[data-slot], textarea[data-slot]");
        const grouped = entry.grouped;
        if (entry.kind === "ComboboxField") {
          assert.equal(await page.locator(`[data-case="${entry.id}"] [data-slot="input-group"]`).count(), entry.grouped ? 1 : 0);
          assert.equal(await page.locator(`[data-case="${entry.id}"] [data-slot="combobox-input-group"]`).count(), 1);
          assert.equal(await page.locator(`[data-case="${entry.id}"] [data-input-wrapper]`).count(), 0);
        }
        const check = (condition: boolean, message: string) => {
          if (!condition) failures.push(`${dark ? "dark" : "light"} ${entry.id}: ${message}`);
        };
        for (const open of [false, true]) {
          await field.evaluate((element, value) => element.toggleAttribute("data-popup-open", value), open);
          await field.focus();
          const styles = await field.evaluate((element) => {
            const css = getComputedStyle(element);
            const group = element.closest('[data-slot="input-group"]');
            const fieldRect = element.getBoundingClientRect();
            const iconCenterOffsets = [...element.parentElement!.querySelectorAll(
              '[data-slot="combobox-clear"], [data-slot="combobox-icon"]'
            )].filter((icon) => icon.getClientRects().length > 0).map((icon) => {
              const rect = icon.getBoundingClientRect();
              return Math.abs(rect.top + rect.height / 2 - fieldRect.top - fieldRect.height / 2);
            });
            return {
              background: css.backgroundColor, border: css.borderTopWidth,
              shadow: css.boxShadow, padding: css.paddingLeft,
              endPadding: css.paddingInlineEnd,
              height: element.getBoundingClientRect().height,
              groupHeight: group?.getBoundingClientRect().height,
              iconCenterOffsets,
            };
          });
          if (grouped || entry.variant === "ghost") {
            check(styles.background === "rgba(0, 0, 0, 0)", `background (${open ? "open" : "closed"}): ${styles.background}`);
            check(styles.border === "0px", `border: ${styles.border}`);
            check(styles.shadow === "none" || !styles.shadow.match(/[2-9]px/), `unexpected shadow: ${styles.shadow}`);
          }
          if (entry.variant === "ghost" && !grouped) check(styles.padding === "0px", `ghost padding: ${styles.padding}`);
          if (entry.variant !== "ghost" && !grouped) check(styles.padding === "12px", `shared padding: ${styles.padding}`);
          if (entry.clearable || entry.kind === "ComboboxField") check(parseFloat(styles.endPadding) >= 40, `trigger/clear button space: ${styles.endPadding}`);
          if (entry.kind === "ComboboxField") {
            check(styles.iconCenterOffsets.length > 0, "missing visible trigger or clear button");
            check(styles.iconCenterOffsets.every((offset) => offset <= 0.5), `icon vertical offsets: ${styles.iconCenterOffsets.join(", ")}`);
          }
          if (grouped && entry.kind !== "Textarea") {
            check(styles.height <= styles.groupHeight!, `input exceeds group height: ${styles.height}/${styles.groupHeight}`);
          }
        }
        await field.evaluate((element) => element.setAttribute("aria-invalid", "true"));
        await field.focus();
        const invalid = await field.evaluate((element) => {
          const target = element.closest('[data-slot="input-group"]') || element;
          const reference = document.createElement("span");
          reference.style.color = "var(--destructive)";
          document.body.append(reference);
          const result = {
            border: getComputedStyle(target).borderTopColor,
            destructive: getComputedStyle(reference).color,
            fieldShadow: getComputedStyle(element).boxShadow,
          };
          reference.remove();
          return result;
        });
        if (entry.variant !== "ghost") check(invalid.border === invalid.destructive, `invalid border: ${invalid.border} / ${invalid.destructive}`);
        if (grouped || entry.variant === "ghost") check(!/0px 0px 0px [1-9]\d*px/.test(invalid.fieldShadow), `invalid inner ring: ${invalid.fieldShadow}`);
        await field.evaluate((element) => { (element as HTMLInputElement).disabled = true; });
        const disabled = await field.evaluate((element) => {
          const group = element.closest('[data-slot="input-group"]') ||
            element.closest("[data-input-wrapper]") ||
            element.closest('[data-slot="combobox-input-group"]');
          let opacity = 1;
          for (let node: Element | null = element; node && node.tagName !== "SECTION"; node = node.parentElement) {
            opacity *= Number(getComputedStyle(node).opacity);
          }
          return {
            opacity,
            pointerEvents: getComputedStyle(group || element).pointerEvents,
          };
        });
        check(disabled.opacity === 0.5, `disabled effective opacity: ${disabled.opacity}`);
        check(disabled.pointerEvents === "none", `disabled pointer events: ${disabled.pointerEvents}`);
        await field.evaluate((element) => {
          (element as HTMLInputElement).disabled = false;
          element.removeAttribute("aria-invalid");
        });
      }
    }
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
});
