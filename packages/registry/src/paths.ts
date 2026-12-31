/**
 * Release paths are POSIX-style paths relative to `packages/ui/src` and GitHub
 * release asset areas. The same validation is used by the release builder and
 * by the CLI when reading untrusted download metadata.
 */

const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;
const WINDOWS_DRIVE = /^[A-Za-z]:/;
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

export function getReleasePathError(relativePath: unknown): string | null {
  if (typeof relativePath !== "string" || relativePath.length === 0) {
    return "path must be a non-empty string";
  }

  if (relativePath.length > 1024) {
    return "path is too long";
  }

  if (relativePath.includes("\\")) {
    return "Windows path separators are not allowed";
  }

  if (relativePath.includes("\0")) {
    return "NUL characters are not allowed";
  }

  if (relativePath.startsWith("/")) {
    return "absolute paths are not allowed";
  }

  if (WINDOWS_DRIVE.test(relativePath)) {
    return "Windows drive paths are not allowed";
  }

  if (relativePath.includes("%")) {
    return "percent-encoded or ambiguous characters are not allowed";
  }

  const segments = relativePath.split("/");
  for (const segment of segments) {
    if (segment === "") {
      return "empty path segments are not allowed";
    }

    if (segment === "." || segment === "..") {
      return "relative traversal segments are not allowed";
    }

    if (segment.endsWith(".")) {
      return "segments ending with a dot are not allowed";
    }

    if (!SAFE_SEGMENT.test(segment)) {
      return `segment "${segment}" contains invalid characters`;
    }

    if (WINDOWS_RESERVED.test(segment)) {
      return `segment "${segment}" is a reserved Windows device name`;
    }
  }

  return null;
}

export function isSafeReleasePath(relativePath: unknown): relativePath is string {
  return getReleasePathError(relativePath) === null;
}

export function assertSafeReleasePath(
  relativePath: unknown,
  label = "release"
): asserts relativePath is string {
  const reason = getReleasePathError(relativePath);
  if (reason) {
    throw new Error(
      `Invalid ${label} path "${String(relativePath)}": ${reason}`
    );
  }
}
