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

export type FetchLike = typeof fetch;

type RequestOptions = {
  fetchImpl?: FetchLike;
  timeoutMs?: number;
};

function assertHttpUrl(url: string) {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid resource URL: ${url}`);
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(
      `Unsupported URL protocol "${parsed.protocol}" for resource ${url}`
    );
  }
}

async function withRequest<T>(
  url: string,
  { fetchImpl = fetch, timeoutMs = 15_000 }: RequestOptions,
  consume: (response: Response) => Promise<T>
): Promise<T> {
  assertHttpUrl(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { accept: "*/*" },
    });
    return await consume(response);
  } catch (error) {
    if (error instanceof HttpError) throw error;

    if (controller.signal.aborted) {
      throw new Error(`Request timed out after ${timeoutMs}ms: ${url}`);
    }

    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Network error while fetching ${url}: ${message}`, {
      cause: error,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(
  url: string,
  options: RequestOptions = {}
): Promise<unknown> {
  const text = await withRequest(url, options, async (response) => {
    if (!response.ok) {
      throw new HttpError(url, response.status, response.statusText);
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

  return withRequest(url, options, async (response) => {
    if (!response.ok) {
      throw new HttpError(url, response.status, response.statusText);
    }

    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new Error(
        `Resource ${url} is too large (${contentLength} bytes, limit ${maxBytes})`
      );
    }

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > maxBytes) {
      throw new Error(
        `Resource ${url} is too large (${bytes.byteLength} bytes, limit ${maxBytes})`
      );
    }

    return bytes;
  });
}
