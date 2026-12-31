import { z } from "zod";
import { RegistrySemverSchema } from "./semver";

export const REGISTRY_LIFECYCLE_STATUSES = [
  "active",
  "deprecated",
  "blocked",
] as const;

export type RegistryLifecycleStatus =
  (typeof REGISTRY_LIFECYCLE_STATUSES)[number];

export const REGISTRY_LIFECYCLE_OVERLAY_SCHEMA_VERSION = 1 as const;

const ISO_8601_TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/;

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function isValidIso8601Timestamp(value: string): boolean {
  const match = ISO_8601_TIMESTAMP_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const timezone = match[8]!;

  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;

  if (timezone !== "Z") {
    const offsetHours = Number(timezone.slice(1, 3));
    const offsetMinutes = Number(timezone.slice(4, 6));
    if (offsetHours > 23 || offsetMinutes > 59) return false;
  }

  return !Number.isNaN(Date.parse(value));
}

export const RegistryLifecycleTimestampSchema = z
  .string()
  .refine(
    isValidIso8601Timestamp,
    "Expected a valid ISO 8601 timestamp with a timezone (for example 2027-03-01T00:00:00.000Z)"
  );

const RegistryLifecycleMessageSchema = z
  .string()
  .max(1000, "Lifecycle message must be at most 1000 characters")
  .refine(
    (value) => value.trim().length > 0,
    "Lifecycle message must not be empty"
  );

const RegistryLifecycleRecommendedVersionSchema = RegistrySemverSchema;

export const RegistryActiveLifecycleSchema = z.strictObject({
  status: z.literal("active"),
});

export const RegistryDeprecatedLifecycleSchema = z.strictObject({
  status: z.literal("deprecated"),
  deprecatedAt: RegistryLifecycleTimestampSchema.optional(),
  sunsetAt: RegistryLifecycleTimestampSchema.optional(),
  recommendedVersion: RegistryLifecycleRecommendedVersionSchema.optional(),
  message: RegistryLifecycleMessageSchema.optional(),
});

export const RegistryBlockedLifecycleSchema = z.strictObject({
  status: z.literal("blocked"),
  blockedAt: RegistryLifecycleTimestampSchema.optional(),
  recommendedVersion: RegistryLifecycleRecommendedVersionSchema.optional(),
  message: RegistryLifecycleMessageSchema.optional(),
});

export const RegistryLifecycleSchema = z.discriminatedUnion("status", [
  RegistryActiveLifecycleSchema,
  RegistryDeprecatedLifecycleSchema,
  RegistryBlockedLifecycleSchema,
]);

export const RegistryLifecycleOverlaySchema = z.strictObject({
  schemaVersion: z.literal(REGISTRY_LIFECYCLE_OVERLAY_SCHEMA_VERSION),
  versions: z.record(
    RegistryLifecycleRecommendedVersionSchema,
    RegistryLifecycleSchema
  ),
});

export type RegistryLifecycle = z.infer<typeof RegistryLifecycleSchema>;
export type RegistryActiveLifecycle = z.infer<
  typeof RegistryActiveLifecycleSchema
>;
export type RegistryDeprecatedLifecycle = z.infer<
  typeof RegistryDeprecatedLifecycleSchema
>;
export type RegistryBlockedLifecycle = z.infer<
  typeof RegistryBlockedLifecycleSchema
>;
export type RegistryLifecycleOverlay = z.infer<
  typeof RegistryLifecycleOverlaySchema
>;

export const ACTIVE_REGISTRY_LIFECYCLE: RegistryActiveLifecycle = {
  status: "active",
};

export function resolveEffectiveRegistryLifecycle(
  manifestLifecycle: RegistryLifecycle | undefined,
  overlayLifecycle: RegistryLifecycle | undefined
): RegistryLifecycle {
  return overlayLifecycle ?? manifestLifecycle ?? ACTIVE_REGISTRY_LIFECYCLE;
}
