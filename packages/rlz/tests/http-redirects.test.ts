import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchBytes, UrlPolicyError } from "../src/registry/http";
import type { FetchLike } from "../src/registry/http";
import { startServer } from "./helpers/release-fixture";

function requestUrl(input: string | URL | Request): string {
  if (typeof input === "string") return input;
  return input instanceof URL ? input.href : input.url;
}

function redirect(location: string, status = 302): Response {
  return new Response(null, {
    status,
    headers: { location },
  });
}

function finalResponse(
  url: string,
  body = "ok",
  status = 200
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "",
    url,
    headers: new Headers({ "content-type": "text/plain" }),
    body: null,
    arrayBuffer: async () => new TextEncoder().encode(body).buffer,
    text: async () => body,
  } as unknown as Response;
}

test("HTTPS redirects to trusted HTTPS hosts are followed manually", async () => {
  const source =
    "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/button.tsx";
  const target =
    "https://objects.githubusercontent.com/github-production-release-asset/button.tsx";
  const calls: Array<{ url: string; redirect: RequestRedirect | undefined }> = [];

  const fetchImpl: FetchLike = async (input, init) => {
    const url = requestUrl(input);
    calls.push({ url, redirect: init?.redirect });
    if (url === source) {
      return redirect(target, 302);
    }
    if (url === target) {
      return new Response("button-source", { status: 200 });
    }
    throw new Error(`Unexpected request: ${url}`);
  };

  const bytes = await fetchBytes(source, { fetchImpl });
  assert.equal(bytes.toString("utf8"), "button-source");
  assert.deepEqual(calls, [
    { url: source, redirect: "manual" },
    { url: target, redirect: "manual" },
  ]);
});

test("HTTPS to HTTP redirects are rejected", async () => {
  const source =
    "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/button.tsx";
  let calls = 0;

  const fetchImpl: FetchLike = async (input) => {
    calls++;
    assert.equal(
      requestUrl(input),
      source
    );
    return redirect(
      "http://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/button.tsx"
    );
  };

  await assert.rejects(
    fetchBytes(source, { fetchImpl }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /Refusing insecure redirect/.test(error.message)
  );
  assert.equal(calls, 1);
});

test("external redirect destinations are rejected", async () => {
  const source = "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/a.tsx";
  let calls = 0;

  const fetchImpl: FetchLike = async () => {
    calls++;
    return redirect("https://example.invalid/a.tsx");
  };

  await assert.rejects(
    fetchBytes(source, { fetchImpl }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /unauthorized destination/.test(error.message)
  );
  assert.equal(calls, 1);
});

test("arbitrary githubusercontent.com subdomains are rejected", async () => {
  const source = "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/a.tsx";
  let calls = 0;

  const fetchImpl: FetchLike = async () => {
    calls++;
    return redirect(
      "https://attacker.githubusercontent.com/release-asset/a.tsx"
    );
  };

  await assert.rejects(
    fetchBytes(source, { fetchImpl }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /unauthorized destination/.test(error.message)
  );
  assert.equal(calls, 1);
});

test("invalid redirect URLs are rejected without following them", async () => {
  const source = "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/a.tsx";
  let calls = 0;

  const fetchImpl: FetchLike = async () => {
    calls++;
    return redirect("http://[invalid");
  };

  await assert.rejects(
    fetchBytes(source, { fetchImpl }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /Invalid redirect URL/.test(error.message)
  );
  assert.equal(calls, 1);
});

test("missing Location headers and excessive redirects are rejected", async () => {
  const source = "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/a.tsx";

  await assert.rejects(
    fetchBytes(source, {
      fetchImpl: async () => new Response(null, { status: 302 }),
    }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /missing a Location header/.test(error.message)
  );

  let calls = 0;
  await assert.rejects(
    fetchBytes(source, {
      maxRedirects: 2,
      fetchImpl: async (input) => {
        calls++;
        const current = requestUrl(input);
        return redirect(
          `${current.replace(/\/loop-(\d+)$/, "")}/loop-${calls + 1}`
        );
      },
    }),
    (error: unknown) =>
      error instanceof UrlPolicyError && /Too many redirects/.test(error.message)
  );
  assert.equal(calls, 3);
});

test("invalid or untrusted final response URLs are rejected", async () => {
  const source = "https://github.com/Rlzee/rlz-ui/releases/download/v1.0.0/a.tsx";

  await assert.rejects(
    fetchBytes(source, {
      fetchImpl: async () => finalResponse("file:///etc/passwd"),
    }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /Unsupported URL protocol/.test(error.message)
  );

  await assert.rejects(
    fetchBytes(source, {
      fetchImpl: async () => finalResponse("https://example.invalid/final"),
    }),
    (error: unknown) =>
      error instanceof UrlPolicyError &&
      /unauthorized destination/.test(error.message)
  );
});

test("normal HTTP requests and same-host HTTP redirects still work", async (t) => {
  const routes = {
    "/redirect": {
      status: 302,
      headers: { location: "/final" },
    },
    "/final": {
      body: "plain-http-ok",
    },
  };
  const server = await startServer(t, routes);

  assert.equal(
    (await fetchBytes(`${server.origin}/final`)).toString("utf8"),
    "plain-http-ok"
  );
  assert.equal(
    (await fetchBytes(`${server.origin}/redirect`)).toString("utf8"),
    "plain-http-ok"
  );
  assert.deepEqual(server.requests, ["/final", "/redirect", "/final"]);
});
