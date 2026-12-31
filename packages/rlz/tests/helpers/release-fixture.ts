import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestContext } from "node:test";
import {
  generateReleaseBundle,
  type ReleaseBundle,
} from "../../../registry/src/release-builder";

export const COMMIT_A = "a".repeat(40);
export const COMMIT_B = "b".repeat(40);

export const BUTTON_V1 = `const marker = "button-v1";\nexport function Button() {\n  return <button data-slot="button">{marker}</button>;\n}\n`;
export const BUTTON_V2 = `const marker = "button-v2";\nexport function Button() {\n  return <button data-slot="button">{marker}</button>;\n}\n`;
export const HELPER_SOURCE = `export function helper() {\n  return true;\n}\n`;
export const GLOBALS_CSS = `/* globals */\n`;
export const GLOBALS_VITE_CSS = `/* globals vite */\n`;

export type Route = {
  status?: number;
  body?: string | Buffer;
  headers?: Record<string, string>;
};

export async function writeFixtureRepo(
  repoRoot: string,
  {
    buttonSource = BUTTON_V1,
    helperSource = HELPER_SOURCE,
  }: { buttonSource?: string; helperSource?: string } = {}
) {
  const uiRoot = path.join(repoRoot, "packages", "ui");
  await mkdir(path.join(uiRoot, "src", "components", "ui"), {
    recursive: true,
  });
  await mkdir(path.join(uiRoot, "src", "hooks"), { recursive: true });
  await mkdir(path.join(uiRoot, "src", "styles"), { recursive: true });

  await writeFile(
    path.join(uiRoot, "registry.json"),
    JSON.stringify(
      {
        schemaVersion: 1,
        items: {
          button: {
            id: "button",
            name: "Button",
            type: "component",
            version: "1.0.0",
            path: "components/ui/button.tsx",
            dependencies: [],
            registryDependencies: ["helper"],
          },
          helper: {
            id: "helper",
            name: "helper",
            type: "hook",
            version: "1.0.0",
            path: "hooks/helper.ts",
          },
        },
        presets: {},
      },
      null,
      2
    )
  );
  await writeFile(
    path.join(uiRoot, "src", "components", "ui", "button.tsx"),
    buttonSource
  );
  await writeFile(
    path.join(uiRoot, "src", "hooks", "helper.ts"),
    helperSource
  );
  await writeFile(
    path.join(uiRoot, "src", "styles", "globals.css"),
    GLOBALS_CSS
  );
  await writeFile(
    path.join(uiRoot, "src", "styles", "globals.vite.css"),
    GLOBALS_VITE_CSS
  );
}

export async function fixtureRepo(
  t: TestContext,
  options: { buttonSource?: string; helperSource?: string } = {}
) {
  const repoRoot = await mkdtemp(path.join(tmpdir(), "rlz-release-repo-"));
  t.after(() => rm(repoRoot, { recursive: true, force: true }));
  await writeFixtureRepo(repoRoot, options);
  return repoRoot;
}

export function makeBundle(
  repoRoot: string,
  {
    version = "1.0.0",
    commit = COMMIT_A,
    minCliVersion = "1.1.0",
  }: { version?: string; commit?: string; minCliVersion?: string } = {}
) {
  return generateReleaseBundle({
    repoRoot,
    version,
    commit,
    minCliVersion,
  });
}

export function registerBundle(
  routes: Record<string, Route>,
  prefix: string,
  bundle: ReleaseBundle
) {
  routes[`${prefix}/registry.json`] = { body: bundle.manifestJson };
  for (const asset of bundle.assets) {
    routes[`${prefix}/${asset.asset}`] = { body: asset.contents };
  }
}

export function registerLatest(
  routes: Record<string, Route>,
  bundle: ReleaseBundle
) {
  routes["/latest.json"] = { body: bundle.latestJson };
}

export async function startServer(
  t: TestContext,
  routes: Record<string, Route>
) {
  const requests: string[] = [];

  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
    requests.push(pathname);
    const route = routes[pathname];

    if (!route) {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("Not found");
      return;
    }

    response.writeHead(route.status ?? 200, {
      "content-type": pathname.endsWith(".json")
        ? "application/json"
        : "text/plain",
      ...route.headers,
    });
    response.end(route.body ?? "");
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections?.();
        server.close((error) => (error ? reject(error) : resolve()));
      })
  );

  const { port } = server.address() as AddressInfo;
  return {
    origin: `http://127.0.0.1:${port}`,
    requests,
  };
}

export async function makeTempDir(t: TestContext, prefix: string) {
  const dir = await mkdtemp(path.join(tmpdir(), prefix));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

export function installMockFetch(routes: Record<string, Route>) {
  const originalFetch = globalThis.fetch;
  const requests: string[] = [];

  globalThis.fetch = (async (
    input: string | URL | Request,
    _init?: RequestInit
  ) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    const url = new URL(rawUrl);
    requests.push(url.pathname);

    const route = routes[url.pathname];
    if (!route) {
      return new Response("Not found", {
        status: 404,
        headers: { "content-type": "text/plain" },
      });
    }

    const body =
      typeof route.body === "string"
        ? route.body
        : Buffer.isBuffer(route.body)
          ? route.body.toString("utf8")
          : "";
    return new Response(body, {
      status: route.status ?? 200,
      headers: {
        "content-type": url.pathname.endsWith(".json")
          ? "application/json"
          : "text/plain",
        ...route.headers,
      },
    });
  }) as typeof fetch;

  return {
    requests,
    restore() {
      globalThis.fetch = originalFetch;
    },
  };
}
