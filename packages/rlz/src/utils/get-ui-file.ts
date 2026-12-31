import fs from "fs-extra";
import path from "path";
import { createHash } from "node:crypto";
import { fetchBytes, type FetchLike } from "@/registry/http";

export type DownloadFileOptions = {
  timeoutMs?: number;
  expectedSha256?: string;
  fetchImpl?: FetchLike;
};

export async function downloadFile(
  url: string,
  destPathOrDir: string,
  {
    timeoutMs = 15_000,
    expectedSha256,
    fetchImpl,
  }: DownloadFileOptions = {}
): Promise<void> {
  // Allow callers to pass either a full destination file path or a destination
  // directory. If a directory is provided (no extension), derive the file
  // name from the URL's pathname.
  const isLikelyDirectory = path.extname(destPathOrDir) === "";
  const destPath = isLikelyDirectory
    ? path.join(destPathOrDir, path.basename(new URL(url).pathname))
    : destPathOrDir;

  const dir = path.dirname(destPath);
  fs.ensureDirSync(dir);

  const bytes = await fetchBytes(url, { timeoutMs, fetchImpl });

  if (expectedSha256) {
    const actual = createHash("sha256").update(bytes).digest("hex");
    const expected = expectedSha256.toLowerCase();
    if (actual !== expected) {
      throw new Error(
        `Checksum mismatch for ${url}: expected ${expected}, received ${actual}`
      );
    }
  }

  try {
    await fs.writeFile(destPath, bytes);
  } catch (error) {
    await fs.remove(destPath).catch(() => undefined);
    throw error;
  }
}

export function getUiFile(
  url: string,
  destPathOrDir: string,
  timeoutMs = 15_000,
  expectedSha256?: string
): Promise<void> {
  return downloadFile(url, destPathOrDir, { timeoutMs, expectedSha256 });
}
