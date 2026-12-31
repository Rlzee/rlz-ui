export class HttpError extends Error {
  constructor(
    readonly url: string,
    readonly status: number,
    statusText: string
  ) {
    super(
      `Request failed for ${url}: HTTP ${status}${
        statusText ? ` ${statusText}` : ""
      }`
    );
    this.name = "HttpError";
  }
}

/** Error raised when a redirect or URL violates the download policy. */
export class UrlPolicyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UrlPolicyError";
  }
}

export type FetchLike = typeof fetch;

type RequestOptions = {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  /** Hosts explicitly allowed as cross-origin redirect targets. */
  allowedRedirectHosts?: string[];
  maxRedirects?: number;
};

/**
 * GitHub release downloads normally redirect from github.com to
 * objects.githubusercontent.com or release-assets.githubusercontent.com.
 * Only the initial host and these trusted GitHub hosts are accepted.
 */
export const DEFAULT_ALLOWED_REDIRECT_HOSTS = [
  "github.com",
  "www.github.com",
  "api.github.com",
  "objects.githubusercontent.com",
  "release-assets.githubusercontent.com",
] as const;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function assertHttpUrl(value: string | URL): URL {
  let parsed: URL;
  try {
    parsed = value instanceof URL ? new URL(value.href) : new URL(value);
  } catch {
    throw new UrlPolicyError(`Invalid resource URL: ${String(value)}`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new UrlPolicyError(
      `Unsupported URL protocol "${parsed.protocol}" for resource ${parsed.href}`
    );
  }

  if (!parsed.hostname) {
    throw new UrlPolicyError(`Invalid resource URL: ${parsed.href}`);
  }

  if (parsed.username || parsed.password) {
    throw new UrlPolicyError(
      `URL credentials are not allowed for resource ${parsed.href}`
    );
  }

  return parsed;
}

function isAllowedRedirectHost(hostname: string, allowedHosts: Set<string>) {
  if (allowedHosts.has(hostname)) return true;
  // GitHub-controlled content hosts use subdomains of githubusercontent.com.
  return (
    hostname.endsWith(".githubusercontent.com") &&
    hostname.length > ".githubusercontent.com".length
  );
}

function validateRedirectTarget(
  from: URL,
  to: URL,
  allowedHosts: Set<string>
): void {
  if (from.protocol === "https:" && to.protocol !== "https:") {
    throw new UrlPolicyError(
      `Refusing insecure redirect from ${from.href} to ${to.href}`
    );
  }

  const sameHost = to.host === from.host;
  if (sameHost) return;

  if (!isAllowedRedirectHost(to.hostname, allowedHosts)) {
    throw new UrlPolicyError(
      `Refusing redirect from ${from.href} to unauthorized destination ${to.href}`
    );
  }

  // Trusted external hosts must be contacted over HTTPS when the source was
  // HTTPS, and must use their default port.
  if (from.protocol === "https:" && to.port !== "") {
    throw new UrlPolicyError(
      `Refusing redirect from ${from.href} to unauthorized port at ${to.href}`
    );
  }
}

async function fetchWithRedirectPolicy(
  initialUrl: string,
  options: RequestOptions,
  signal: AbortSignal
): Promise<{ response: Response; finalUrl: URL }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const allowedHosts = new Set<string>(
    options.allowedRedirectHosts ?? DEFAULT_ALLOWED_REDIRECT_HOSTS
  );
  const maxRedirects = options.maxRedirects ?? 5;

  let currentUrl = assertHttpUrl(initialUrl);
  let redirectCount = 0;

  while (true) {
    const response = await fetchImpl(currentUrl.href, {
      method: "GET",
      redirect: "manual",
      signal,
      headers: { accept: "*/*" },
    });

    // Verify the final response URL when the runtime reports one. Some fetch
    // implementations could still follow a redirect despite `manual`; this
    // check makes sure the destination obeys the same policy.
    let responseUrl = currentUrl;
    if (response.url) {
      responseUrl = assertHttpUrl(response.url);
      if (responseUrl.href !== currentUrl.href) {
        validateRedirectTarget(currentUrl, responseUrl, allowedHosts);
      }
    }

    if (!REDIRECT_STATUSES.has(response.status)) {
      return { response, finalUrl: responseUrl };
    }

    const location = response.headers.get("location");
    if (!location) {
      await response.body?.cancel().catch(() => undefined);
      throw new UrlPolicyError(
        `Redirect from ${currentUrl.href} is missing a Location header`
      );
    }

    if (redirectCount >= maxRedirects) {
      await response.body?.cancel().catch(() => undefined);
      throw new UrlPolicyError(
        `Too many redirects while fetching ${initialUrl} (limit ${maxRedirects})`
      );
    }

    let nextUrl: URL;
    try {
      nextUrl = assertHttpUrl(new URL(location, currentUrl));
    } catch (error) {
      await response.body?.cancel().catch(() => undefined);
      if (error instanceof UrlPolicyError) throw error;
      throw new UrlPolicyError(
        `Invalid redirect URL from ${currentUrl.href}: ${location}`
      );
    }

    validateRedirectTarget(currentUrl, nextUrl, allowedHosts);
    await response.body?.cancel().catch(() => undefined);
    currentUrl = nextUrl;
    redirectCount++;
  }
}

async function withRequest<T>(
  url: string,
  options: RequestOptions,
  consume: (response: Response, finalUrl: string) => Promise<T>
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 15_000;
  // Validate the initial URL before starting the request and timer.
  assertHttpUrl(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let finalUrl = url;

  try {
    const { response, finalUrl: resolvedUrl } = await fetchWithRedirectPolicy(
      url,
      options,
      controller.signal
    );
    finalUrl = resolvedUrl.href;
    return await consume(response, finalUrl);
  } catch (error) {
    if (
      error instanceof HttpError ||
      error instanceof UrlPolicyError
    ) {
      throw error;
    }

    if (controller.signal.aborted) {
      throw new Error(`Request timed out after ${timeoutMs}ms: ${url}`);
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Network error while fetching ${finalUrl}: ${message}`,
      { cause: error }
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(
  url: string,
  options: RequestOptions = {}
): Promise<unknown> {
  const text = await withRequest(url, options, async (response, finalUrl) => {
    if (!response.ok) {
      throw new HttpError(finalUrl, response.status, response.statusText);
    }
    return response.text();
  });

  try {
    return JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid JSON from ${url}: ${message}`, { cause: error });
  }
}

export async function fetchBytes(
  url: string,
  options: RequestOptions & { maxBytes?: number } = {}
): Promise<Buffer> {
  const maxBytes = options.maxBytes ?? 20 * 1024 * 1024;

  return withRequest(url, options, async (response, finalUrl) => {
    if (!response.ok) {
      throw new HttpError(finalUrl, response.status, response.statusText);
    }

    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new Error(
        `Resource ${finalUrl} is too large (${contentLength} bytes, limit ${maxBytes})`
      );
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) {
      throw new Error(
        `Resource ${finalUrl} is too large (${bytes.byteLength} bytes, limit ${maxBytes})`
      );
    }

    return bytes;
  });
}
