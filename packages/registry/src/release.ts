import { z } from "zod";
import { RegistryItemSchema } from "./items/schema";
import { RegistryLifecycleSchema } from "./lifecycle";
import { RegistryPresetSchema } from "./presets/schema";
import { RegistrySemverSchema } from "./semver";

export {
  REGISTRY_SEMVER_PATTERN,
  RegistrySemverSchema,
} from "./semver";

/** Schema version of a published, versioned registry release manifest. */
export const REGISTRY_MANIFEST_SCHEMA_VERSION = 2 as const;

export const ReleaseFileSchema = z.object({
  // Flat asset filename published alongside the release manifest.
  asset: z
    .string()
    .regex(
      /^[A-Za-z0-9][A-Za-z0-9._-]*$/,
      "Release asset names must not contain paths or unsafe characters"
    ),
  sha256: z.string().regex(/^[a-f0-9]{64}$/, "Expected a lowercase SHA-256"),
});

export const RegistryReleaseManifestSchema = z
  .object({
    schemaVersion: z.literal(REGISTRY_MANIFEST_SCHEMA_VERSION),
    version: RegistrySemverSchema,
    minCliVersion: RegistrySemverSchema,
    /**
     * Optional for backward compatibility with legacy schema v2 manifests.
     * Newly generated manifests always include lifecycle metadata.
     */
    lifecycle: RegistryLifecycleSchema.optional(),
    release: z.object({
      tag: z.string().regex(/^v\d+\.\d+\.\d+$/),
      commit: z
        .string()
        .regex(/^[a-f0-9]{40}$/, "Expected a full lowercase commit SHA"),
    }),
    styles: z.object({
      globals: z.string().min(1),
      vite: z.string().min(1),
    }),
    items: z.record(z.string(), RegistryItemSchema),
    presets: z.record(z.string(), RegistryPresetSchema),
    files: z.record(z.string(), ReleaseFileSchema),
  })
  .superRefine((manifest, ctx) => {
    const expectedTag = `v${manifest.version}`;
    if (manifest.release.tag !== expectedTag) {
      ctx.addIssue({
        code: "custom",
        path: ["release", "tag"],
        message: `Release tag "${manifest.release.tag}" does not match version "${manifest.version}" (expected "${expectedTag}")`,
      });
    }
  });

export const RegistryLatestSchema = z
  .object({
    version: RegistrySemverSchema,
    tag: z.string().regex(/^v\d+\.\d+\.\d+$/),
    commit: z
      .string()
      .regex(/^[a-f0-9]{40}$/, "Expected a full lowercase commit SHA"),
  })
  .superRefine((latest, ctx) => {
    const expectedTag = `v${latest.version}`;
    if (latest.tag !== expectedTag) {
      ctx.addIssue({
        code: "custom",
        path: ["tag"],
        message: `Latest tag "${latest.tag}" does not match version "${latest.version}" (expected "${expectedTag}")`,
      });
    }
  });

export type RegistryReleaseFile = z.infer<typeof ReleaseFileSchema>;
export type RegistryReleaseManifest = z.infer<
  typeof RegistryReleaseManifestSchema
>;
export type RegistryLatest = z.infer<typeof RegistryLatestSchema>;
