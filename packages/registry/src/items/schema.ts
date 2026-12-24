import { z } from "zod";
import { BaseRegistryItemSchema } from "../base-schema";
import { ComponentCapabilitiesSchema } from "../capabilities/schema";

export const ComponentIconSchema = z.object({
  name: z.string(),
  libraries: z.record(z.string(), z.string()),
});

export const RegistryComponentItemSchema = BaseRegistryItemSchema.extend({
  type: z.literal("component"),
  destPath: z.string().optional(),
  registryDependencies: z.array(z.string()).optional(),
  allowManualInstall: z
    .union([z.boolean(), z.literal("deprecated")])
    .optional(),
  // What the component exposes so the Creator can generate its panel.
  capabilities: ComponentCapabilitiesSchema.optional(),
  // Icons imported by the component source, keyed by semantic name and library
  // export so consumers can convert between icon libraries from metadata.
  icons: z.array(ComponentIconSchema).optional(),
});

export const RegistryHookItemSchema = BaseRegistryItemSchema.extend({
  type: z.literal("hook"),
  hookType: z.enum(["client", "server"]).optional(),
});

export const RegistryLibItemSchema = BaseRegistryItemSchema.extend({
  type: z.literal("lib"),
});

export const RegistryItemSchema = z.discriminatedUnion("type", [
  RegistryComponentItemSchema,
  RegistryHookItemSchema,
  RegistryLibItemSchema,
]);
