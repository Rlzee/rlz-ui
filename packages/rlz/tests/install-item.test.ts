import assert from "node:assert/strict";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import type { Registry, RegistryPreset } from "@rlzee/registry";
import type { rlzConfig } from "../src/config/types";
import { installItem } from "../src/utils/install-item";

const config: rlzConfig = {
  framework: "next",
  dirs: { root: "src" },
  css: "src/app/globals.css",
  aliases: { components: "@/components", hooks: "@/hooks", lib: "@/lib" },
  icons: "lucide",
};

const registry: Registry = {
  schemaVersion: 1,
  presets: {},
  items: {
    button: {
      id: "button",
      name: "Button",
      type: "component",
      version: "1.0.0",
      path: "components/ui/button.tsx",
      registryDependencies: ["helper"],
    },
    helper: {
      id: "helper",
      name: "Helper",
      type: "hook",
      version: "1.0.0",
      path: "hooks/helper.ts",
    },
  },
};

const preset: RegistryPreset = {
  id: "fixture",
  name: "Fixture",
  type: "preset",
  version: "1.0.0",
  path: "preset.json",
  base: {
    typography: { letterSpacing: 0 },
    layout: { radius: 0.5 },
  },
  colors: [],
  components: {
    button: {
      partClasses: { Root: "rounded-full" },
      variants: { variant: [{ value: "outline", classes: "bg-accent" }] },
    },
  },
};

async function fixture(t: TestContext) {
  const cwd = await mkdtemp(path.join(tmpdir(), "rlz-overwrite-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const dirs = {
    components: path.join(cwd, "components"),
    hooks: path.join(cwd, "hooks"),
  };
  const button = path.join(dirs.components, "ui/button.tsx");
  const helper = path.join(dirs.hooks, "helper.ts");
  await mkdir(path.dirname(button), { recursive: true });
  await mkdir(path.dirname(helper), { recursive: true });
  await writeFile(button, "// Local Button");
  await writeFile(helper, "// Local dependency");
  return {
    button,
    helper,
    options: {
      item: registry.items.button!,
      registry,
      dirs,
      cwd,
      config,
      preset,
    },
  };
}

test("declining leaves the component and its dependencies unchanged", async (t) => {
  const { button, helper, options } = await fixture(t);
  let asked = 0;
  const result = await installItem(
    {
      ...options,
      async confirmOverwrite(file) {
        assert.equal(file, button);
        asked++;
        return false;
      },
    },
    async () =>
      assert.fail("Nothing should be downloaded when the user declines.")
  );
  assert.equal(result, "skipped");
  assert.equal(asked, 1);
  assert.equal(await readFile(button, "utf8"), "// Local Button");
  assert.equal(await readFile(helper, "utf8"), "// Local dependency");
});

test("confirmation replaces only the requested component and reapplies the preset", async (t) => {
  const { button, helper, options } = await fixture(t);
  const result = await installItem(
    {
      ...options,
      async confirmOverwrite(file) {
        assert.equal(file, button);
        return true;
      },
    },
    async (url, destination) => {
      assert.match(url, /\/button\.tsx$/);
      assert.notEqual(destination, button);
      await writeFile(
        destination,
        'const defaultClass = "rounded-md";\nconst buttonVariants = cva(defaultClass, { variants: { variant: { outline: "bg-secondary" } } });\nfunction Button({ variant }) { return <button data-slot="button" className={buttonVariants({ variant })} />; }'
      );
    }
  );
  assert.equal(result, "overwritten");
  assert.match(await readFile(button, "utf8"), /const defaultClass = "rounded-full"/);
  assert.match(await readFile(button, "utf8"), /cva\(defaultClass/);
  assert.match(await readFile(button, "utf8"), /outline: "bg-accent"/);
  assert.equal(await readFile(helper, "utf8"), "// Local dependency");
  assert.deepEqual(await readdir(path.dirname(button)), ["button.tsx"]);
});

test("the CLI applies preset icon overrides when installing", async (t) => {
  const { button, options } = await fixture(t);
  const buttonItem = registry.items.button;
  assert.ok(buttonItem?.type === "component");
  const registryWithIcons: Registry = {
    ...registry,
    items: {
      ...registry.items,
      button: {
        ...buttonItem,
        icons: [
          {
            name: "loader-circle",
            libraries: { lucide: "LoaderCircle", tabler: "IconLoader" },
          },
        ],
      },
    },
  };
  const result = await installItem(
    {
      ...options,
      registry: registryWithIcons,
      item: registryWithIcons.items.button!,
      config: { ...config, icons: "tabler" },
      preset: {
        ...preset,
        components: undefined,
        recommendations: {
          icons: {
            library: "tabler",
            overrides: {
              button: {
                "loader-circle": { lucide: "LoaderCircle", tabler: "IconHeart" },
              },
            },
          },
        },
      },
      async confirmOverwrite() {
        return true;
      },
    },
    async (_url, destination) => {
      await writeFile(
        destination,
        'import { LoaderCircle } from "lucide-react";\nexport function Button() { return <LoaderCircle />; }\n'
      );
    }
  );
  assert.equal(result, "overwritten");
  const installed = await readFile(button, "utf8");
  assert.match(
    installed,
    /import \{ IconHeart \} from "@tabler\/icons-react";/
  );
  assert.match(installed, /return <IconHeart \/>;/);
});

test("a failed dependency install leaves no component behind for a retry", async (t) => {
  const { button, options } = await fixture(t);
  await rm(button);
  const buttonItem = registry.items.button;
  assert.ok(buttonItem?.type === "component");
  const brokenRegistry: Registry = {
    ...registry,
    items: {
      ...registry.items,
      button: {
        ...buttonItem,
        dependencies: ["not a valid package name!"],
      },
    },
  };
  const download = async (_url: string, destination: string) => {
    await writeFile(
      destination,
      'const defaultClass = "rounded-md";\nconst buttonVariants = cva(defaultClass, { variants: { variant: { outline: "bg-secondary" } } });\nfunction Button() { return <button data-slot="button" className={buttonVariants()} />; }'
    );
  };

  await assert.rejects(
    installItem(
      {
        ...options,
        registry: brokenRegistry,
        item: brokenRegistry.items.button!,
      },
      download
    ),
    /Invalid package name/
  );
  assert.deepEqual(await readdir(path.dirname(button)), []);

  const result = await installItem(options, download);
  assert.equal(result, "added");
  assert.match(await readFile(button, "utf8"), /rounded-full/);
});

test("failed downloads leave the original file intact and clean up staging", async (t) => {
  const { button, options } = await fixture(t);
  await assert.rejects(
    installItem(
      {
        ...options,
        async confirmOverwrite() {
          return true;
        },
      },
      async (_url, destination) => {
        await writeFile(destination, "partial");
        throw new Error("Download failed");
      }
    ),
    /Download failed/
  );
  assert.equal(await readFile(button, "utf8"), "// Local Button");
  assert.deepEqual(await readdir(path.dirname(button)), ["button.tsx"]);
});

test("rejects unsafe component destination paths before downloading", async (t) => {
  const { options } = await fixture(t);
  const buttonItem = registry.items.button;
  assert.ok(buttonItem?.type === "component");
  const unsafePaths = [
    "",
    "../outside",
    "ui/../outside",
    "ui/./button",
    "ui//button",
    "/absolute/ui",
    "C:/windows/ui",
    "ui\\button",
    "ui/%2e%2e/button",
    "ui/bad:name",
    "ui/CON",
    "ui/button.",
  ];

  for (const destPath of unsafePaths) {
    const unsafeRegistry: Registry = {
      ...registry,
      items: {
        ...registry.items,
        button: { ...buttonItem, destPath },
      },
    };
    await assert.rejects(
      installItem(
        {
          ...options,
          registry: unsafeRegistry,
          item: unsafeRegistry.items.button!,
        },
        async () => {
          assert.fail(`Unsafe path "${destPath}" must be rejected before download`);
        }
      ),
      /Invalid destination for item "Button" path in registry/
    );
  }
});
