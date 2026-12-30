import type { ComponentIcon, IconLibraries } from "@rlzee/registry";
import { ICON_LIBS, isKnownIconExport, type IconLib } from "@rlzee/registry";
import {
  Node,
  SyntaxKind,
  type ImportSpecifier,
  type SourceFile,
} from "ts-morph";

export type UpdateIconsOptions = {
  sourceFile: SourceFile;
  iconLib: string;
  icons?: ComponentIcon[];
  /** Per-component user overrides, keyed by semantic icon name. */
  overrides?: Record<string, IconLibraries>;
  componentId?: string;
};

/**
 * Rewrites named icon imports from a supported library to `iconLib`, using
 * the component's declared `icons` metadata and optional user overrides.
 *
 * Each import declaration is converted atomically: if any specifier cannot be
 * proven safe (undeclared icon, missing equivalent, invalid override, type-only
 * or default/namespace mixing), the whole import is left untouched and an
 * explicit warning is reported. Explicit source aliases are preserved; a
 * plain import is renamed in place (import and usages) when that is safe, and
 * falls back to an alias when the new name would collide or alter a property
 * key or re-export.
 */

type ReferenceEdit = { node: Node; text: string };

function directRenameEdits(
  sourceFile: SourceFile,
  namedImport: ImportSpecifier,
  desiredName: string,
  existingIdentifiers: ReadonlySet<string>,
  plannedNames: ReadonlySet<string>
): ReferenceEdit[] | undefined {
  if (existingIdentifiers.has(desiredName) || plannedNames.has(desiredName))
    return undefined;

  const nameNode = namedImport.getNameNode();
  const definitionStart = nameNode.getStart();
  const edits: ReferenceEdit[] = [];

  for (const reference of nameNode.findReferencesAsNodes()) {
    if (reference.getSourceFile() !== sourceFile) return undefined;
    const parent = reference.getParent();
    if (
      reference.getStart() === definitionStart &&
      Node.isImportSpecifier(parent)
    )
      continue;
    if (
      Node.isExportSpecifier(parent) ||
      Node.isShorthandPropertyAssignment(parent) ||
      (Node.isPropertyAssignment(parent) &&
        parent.getNameNode().getStart() === reference.getStart())
    )
      return undefined;
    edits.push({ node: reference, text: desiredName });
  }

  return edits;
}

export function updateIcons({
  sourceFile,
  iconLib,
  icons = [],
  overrides,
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
      if (!Object.hasOwn(ICON_LIBS, library) || !exportName) continue;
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
    if (!sourceLib) continue;
    if (imp.isTypeOnly()) continue;

    const sameLibrary = sourceLib === targetLib;
    const namedImports = imp.getNamedImports();
    const sourceIcons = iconsByLibrary.get(sourceLib);
    const overrideFor = (icon: ComponentIcon) =>
      overrides && Object.hasOwn(overrides, icon.name)
        ? overrides[icon.name]
        : undefined;

    if (sameLibrary) {
      // Nothing to rewrite when no imported specifier has a user override.
      const needsWork = namedImports.some((namedImport) => {
        if (namedImport.isTypeOnly()) return false;
        const icon = sourceIcons?.get(namedImport.getName());
        return (
          icon !== undefined &&
          overrideFor(icon) !== undefined
        );
      });
      if (!needsWork) continue;
    }

    if (imp.getDefaultImport() || imp.getNamespaceImport()) {
      warn(
        `Cannot convert icon import from "${specifier}": only named icon imports are supported; import left unchanged.`
      );
      continue;
    }

    if (namedImports.length === 0) {
      if (!sameLibrary) {
        warn(
          `Cannot convert side-effect import from "${specifier}"; import left unchanged.`
        );
      }
      continue;
    }

    const replacements: {
      node: ImportSpecifier;
      text: string;
      changed: boolean;
      referenceEdits: ReferenceEdit[];
    }[] = [];
    const existingIdentifiers = new Set(
      sourceFile
        .getDescendantsOfKind(SyntaxKind.Identifier)
        .map((identifier) => identifier.getText())
    );
    const plannedNames = new Set<string>();
    let failed = false;

    for (const namedImport of namedImports) {
      const importedName = namedImport.getName();

      if (namedImport.isTypeOnly()) {
        warn(
          `Cannot convert icon import from "${specifier}": it mixes type-only and value imports; import left unchanged.`
        );
        failed = true;
        continue;
      }

      const icon = sourceIcons?.get(importedName);
      if (!icon) {
        warn(
          `Icon export "${importedName}" from "${specifier}" is not declared in the component's icons metadata; import left unchanged.`
        );
        failed = true;
        continue;
      }

      const override = overrideFor(icon);
      let desiredName: string | undefined;
      if (override) {
        desiredName = override[targetLib];
        if (!desiredName) {
          warn(
            `Override for icon "${icon.name}" has no "${targetLib}" export; import from "${specifier}" left unchanged.`
          );
          failed = true;
          continue;
        }
        if (!isKnownIconExport(targetLib, desiredName)) {
          warn(
            `Override for icon "${icon.name}" uses unknown "${targetLib}" export "${desiredName}"; import from "${specifier}" left unchanged.`
          );
          failed = true;
          continue;
        }
      } else {
        desiredName = icon.libraries[targetLib];
        if (!desiredName) {
          warn(
            `Icon "${icon.name}" has no "${targetLib}" equivalent; import from "${specifier}" left unchanged.`
          );
          failed = true;
          continue;
        }
      }

      const aliasText = namedImport.getAliasNode()?.getText();
      if (aliasText) {
        const replacement = `${desiredName} as ${aliasText}`;
        replacements.push({
          node: namedImport,
          text: replacement,
          changed: replacement !== namedImport.getText(),
          referenceEdits: [],
        });
        continue;
      }
      if (desiredName === importedName) {
        replacements.push({
          node: namedImport,
          text: desiredName,
          changed: false,
          referenceEdits: [],
        });
        continue;
      }

      const referenceEdits = directRenameEdits(
        sourceFile,
        namedImport,
        desiredName,
        existingIdentifiers,
        plannedNames
      );
      if (referenceEdits) {
        plannedNames.add(desiredName);
        replacements.push({
          node: namedImport,
          text: desiredName,
          changed: true,
          referenceEdits,
        });
      } else {
        const replacement = `${desiredName} as ${importedName}`;
        replacements.push({
          node: namedImport,
          text: replacement,
          changed: replacement !== namedImport.getText(),
          referenceEdits: [],
        });
      }
    }

    if (failed) continue;

    for (const { node, text, changed, referenceEdits } of replacements) {
      if (!changed) continue;
      for (const edit of referenceEdits) {
        edit.node.replaceWithText(edit.text);
      }
      node.replaceWithText(text);
    }
    if (!sameLibrary) imp.setModuleSpecifier(targetPackage);
  }

  return warnings;
}
