import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";

type Stamp = { mtimeMs: number; size: number };
type ReadSource = (filename: string) => Promise<string>;

/** Bounded LRU, coalesced requests, and source-file invalidation during development. */
export function createSourceCache<T>(maxBytes = 12 * 1024 * 1024, maxEntries = 20) {
  const entries = new Map<string, { value: T; files: Map<string, Stamp>; bytes: number }>();
  const pending = new Map<string, Promise<T>>();
  let bytes = 0;
  const remove = (key: string) => {
    const entry = entries.get(key);
    if (entry) bytes -= entry.bytes;
    entries.delete(key);
  };
  return (input: unknown, load: (read: ReadSource) => Promise<T>): Promise<T> => {
    const key = createHash("sha256").update(JSON.stringify(input)).digest("hex");
    const running = pending.get(key);
    if (running) return running.then((value) => structuredClone(value));
    const work = (async () => {
      const cached = entries.get(key);
      if (cached) {
        const valid = process.env.NODE_ENV === "production" || (
          await Promise.all([...cached.files].map(async ([filename, stamp]) => {
            try {
              const current = await stat(filename);
              return current.mtimeMs === stamp.mtimeMs && current.size === stamp.size;
            } catch {
              return false;
            }
          }))
        ).every(Boolean);
        if (valid) {
          entries.delete(key);
          entries.set(key, cached);
          return cached.value;
        }
        remove(key);
      }
      const files = new Map<string, Stamp>();
      const value = await load(async (filename) => {
        const stamp = await stat(filename);
        files.set(filename, { mtimeMs: stamp.mtimeMs, size: stamp.size });
        return readFile(filename, "utf8");
      });
      const size = Buffer.byteLength(JSON.stringify(value));
      if (size <= maxBytes) {
        remove(key);
        while (entries.size && (entries.size >= maxEntries || bytes + size > maxBytes)) {
          remove(entries.keys().next().value!);
        }
        entries.set(key, { value, files, bytes: size });
        bytes += size;
      }
      return value;
    })();
    pending.set(key, work);
    const cleanup = () => {
      if (pending.get(key) === work) pending.delete(key);
    };
    void work.then(cleanup, cleanup);
    // Callers/runtime tests may modify a bundle; never expose the retained value.
    return work.then((value) => structuredClone(value));
  };
}
