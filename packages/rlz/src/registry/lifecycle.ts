import type {
  RegistryBlockedLifecycle,
  RegistryDeprecatedLifecycle,
  RegistryLifecycle,
} from "@rlzee/registry";
import { logger } from "@/utils/logger";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export class RegistryBlockedError extends Error {
  constructor(
    readonly version: string,
    readonly lifecycle: RegistryBlockedLifecycle
  ) {
    super(formatBlockedLifecycleMessage(version, lifecycle));
    this.name = "RegistryBlockedError";
  }
}

export function formatLifecycleDate(timestamp: string): string {
  const datePart = timestamp.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  if (!year || !month || !day || month < 1 || month > 12) {
    return timestamp;
  }
  return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

export function formatDeprecatedLifecycleWarning(
  version: string,
  lifecycle: RegistryDeprecatedLifecycle
): string {
  const lines = [`⚠ Registry version ${version} is deprecated.`];

  if (lifecycle.message) {
    lines.push(lifecycle.message);
  }

  if (lifecycle.recommendedVersion) {
    lines.push(`Recommended version: ${lifecycle.recommendedVersion}`);
  }

  if (lifecycle.sunsetAt) {
    lines.push(`Support ends: ${formatLifecycleDate(lifecycle.sunsetAt)}.`);
  }

  lines.push("You can continue using this version.");
  return lines.join("\n");
}

export function formatBlockedLifecycleMessage(
  version: string,
  lifecycle: RegistryBlockedLifecycle
): string {
  const lines = [`Registry version ${version} is blocked.`];
  lines.push(`Reason: ${lifecycle.message ?? "No reason was provided."}`);

  if (lifecycle.recommendedVersion) {
    lines.push(`Recommended version: ${lifecycle.recommendedVersion}`);
  }

  return lines.join("\n");
}

/**
 * Central lifecycle policy enforcement for every registry-consuming command.
 * Must only be called once while resolving a registry release.
 */
export function enforceRegistryLifecycle(
  version: string,
  lifecycle: RegistryLifecycle
): void {
  if (lifecycle.status === "blocked") {
    throw new RegistryBlockedError(version, lifecycle);
  }

  if (lifecycle.status === "deprecated") {
    logger.warn(formatDeprecatedLifecycleWarning(version, lifecycle));
  }
}
