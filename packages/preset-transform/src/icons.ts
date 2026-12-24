import type { ComponentIcon } from "@rlz/registry";
import { ICON_LIBS, type IconLib } from "@rlz/registry";
import type { ImportSpecifier, SourceFile } from "ts-morph";

export type UpdateIconsOptions = {
  sourceFile: SourceFile;
  iconLib: string;
  icons?: ComponentIcon[];
  componentId?: string;
};

/**
 * Rewrites named icon imports from another supported library to `iconLib`,
 * using the component's declared `icons` metadata to find each equivalent.
 * Imports are left untouched when a conversion cannot be proven, and every
 * skipped import is reported in the returned warnings.
 */
export function updateIcons({
  sourceFile,
  iconLib,
  icons = [],
  componentId,
}: UpdateIconsOptions): string[] {
  const warnings: string[] = [];
  const warn = (message: string) => {
    warnings.push(`${componentId ? `${componentId}: ` : ""}${message}`);
  };

  if (!Object.hasOwn(ICON_LIBS, iconLib)) {
    warn(`Unknown icon library "${iconLib}".`);
    return warnings;
  }

  const targetLib = iconLib as IconLib;
  const targetPackage = ICON_LIBS[targetLib].package;

  const knownPackages = new Map<string, IconLib>();
  for (const [libKey, libMeta] of Object.entries(ICON_LIBS) as [
    IconLib,
    { package: string }
  ][]) {
    knownPackages.set(libMeta.package, libKey);
  }

  const iconsByLibrary = new Map<IconLib, Map<string, ComponentIcon>>();
  for (const icon of icons) {
    for (const [library, exportName] of Object.entries(icon.libraries)) {
      if (!Object.hasOwn(ICON_LIBS, library)) continue;
      const lib = library as IconLib;
      const byExport =
        iconsByLibrary.get(lib) ?? new Map<string, ComponentIcon>();
      byExport.set(exportName, icon);
      iconsByLibrary.set(lib, byExport);
    }
  }

  for (const imp of sourceFile.getImportDeclarations()) {
    const specifier = imp.getModuleSpecifierValue();
    const sourceLib = knownPackages.get(specifier);
    if (!sourceLib || sourceLib === targetLib || imp.isTypeOnly()) continue;

    const namedImports = imp.getNamedImports();
    if (namedImports.length === 0) {
      if (imp.getDefaultImport() || imp.getNamespaceImport()) {
        warn(
          `Cannot convert icon import from "${specifier}": only named icon imports are supported.`
        );
        continue;
      }
      imp.setModuleSpecifier(targetPackage);
      continue;
    }

    const sourceIcons = iconsByLibrary.get(sourceLib);
    const replacements: { node: ImportSpecifier; text: string }[] = [];
    let failed = false;

    for (const namedImport of namedImports) {
      const importedName = namedImport.getName();
      const icon = sourceIcons?.get(importedName);

      if (!icon) {
        warn(
          `Icon export "${importedName}" from "${specifier}" is not declared in the component's icons metadata; import left unchanged.`
        );
        failed = true;
        continue;
      }

      const desiredName = icon.libraries[targetLib];
      if (!desiredName) {
        warn(
          `Icon "${icon.name}" has no "${targetLib}" equivalent; import from "${specifier}" left unchanged.`
        );
        failed = true;
        continue;
      }

      const aliasText = namedImport.getAliasNode()?.getText();
      let replacement: string;
      if (aliasText) {
        replacement = `${desiredName} as ${aliasText}`;
      } else if (desiredName !== importedName) {
        replacement = `${desiredName} as ${importedName}`;
      } else {
        replacement = desiredName;
      }

      replacements.push({ node: namedImport, text: replacement });
    }

    if (failed) continue;

    for (const { node, text } of replacements) {
      node.replaceWithText(text);
    }
    imp.setModuleSpecifier(targetPackage);
  }

  return warnings;
}
