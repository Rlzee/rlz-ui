import { z } from "zod";

export const REGISTRY_SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export const RegistrySemverSchema = z
  .string()
  .regex(REGISTRY_SEMVER_PATTERN, "Expected a SemVer version like 1.2.0");
