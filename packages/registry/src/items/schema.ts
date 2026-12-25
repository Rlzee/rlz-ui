import { z } from "zod";
import { BaseRegistryItemSchema } from "../base-schema";
import { ComponentCapabilitiesSchema } from "../capabilities/schema";
import {
  IconLibrariesSchema,
  IconMetadataStringSchema,
} from "../icons";

export const ComponentIconSchema = z.object({
  name: IconMetadataStringSchema,
  libraries: IconLibrariesSchema,
});

export const ComponentIconsSchema = z
  .array(ComponentIconSchema)
  .superRefine((icons, ctx) => {
    const names = new Map<string, number>();
    const exportsByLibrary = new Map<string, Map<string, number>>();
    icons.forEach((icon, index) => {
      const duplicateName = names.get(icon.name);
      if (duplicateName !== undefined) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate semantic icon name "${icon.name}" (already declared at index ${duplicateName})`,
          path: [index, "name"],
        });
      } else {
        names.set(icon.name, index);
      }
      for (const [library, exportName] of Object.entries(icon.libraries)) {
        if (!exportName) continue;
        const byExport =
          exportsByLibrary.get(library) ?? new Map<string, number>();
        const duplicateExport = byExport.get(exportName);
        if (duplicateExport !== undefined) {
          ctx.addIssue({
            code: "custom",
            message: `Duplicate "${library}" export "${exportName}" (already declared at index ${duplicateExport})`,
            path: [index, "libraries", library],
          });
        } else {
          byExport.set(exportName, index);
        }
        exportsByLibrary.set(library, byExport);
      }
    });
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
  icons: ComponentIconsSchema.optional(),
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
