import { Node, SyntaxKind, type SourceFile } from "ts-morph";
import type { PresetComponentCustomization } from "@rlzee/registry";

type RemovedAxes = Record<string, PresetComponentCustomization | undefined>;

/** Remove styling props inherited from a dependency whose public axis is disabled. */
export function removeDependencyAxes(source: SourceFile, edits: RemovedAxes): void {
  for (const entry of source.getImportDeclarations()) {
    const specifier = entry.getModuleSpecifierValue();
    if (!specifier.startsWith(".") && !specifier.startsWith("@rlzee/ui/")) continue;
    const id = specifier.split("/").pop()?.replace(/\.[jt]sx?$/, "");
    const axes = Object.entries(edits[id ?? ""]?.variants ?? {})
      .filter(([, values]) => values.length === 0).map(([axis]) => axis);
    if (!axes.length) continue;
    const imports = new Set(entry.getNamedImports().map((item) => item.getAliasNode()?.getText() ?? item.getName()));
    const components = new Set(entry.getNamedImports().filter((item) =>
      !item.isTypeOnly() && /^[A-Z]/.test(item.getName()) && !item.getName().endsWith("Props")
    ).map((item) => item.getAliasNode()?.getText() ?? item.getName()));
    const helpers = new Set(entry.getNamedImports().filter((item) =>
      !item.isTypeOnly() && /Variants$/.test(item.getName())
    ).map((item) => item.getAliasNode()?.getText() ?? item.getName()));

    for (const axis of axes) {
      const affectedTypes = new Set<string>();
      const affectedFunctions = new Set<import("ts-morph").FunctionDeclaration>();
      for (const property of source.getDescendantsOfKind(SyntaxKind.PropertySignature)) {
        if (property.getName() !== axis) continue;
        const type = property.getTypeNode();
        if (type?.getDescendantsOfKind(SyntaxKind.Identifier).some((node) => imports.has(node.getText())) ||
            (Node.isTypeReference(type) && imports.has(type.getTypeName().getText()))) {
          const alias = property.getFirstAncestorByKind(SyntaxKind.TypeAliasDeclaration);
          if (alias) affectedTypes.add(alias.getName());
          const owner = property.getFirstAncestorByKind(SyntaxKind.FunctionDeclaration);
          if (owner) affectedFunctions.add(owner);
          property.remove();
        }
      }
      for (const call of source.getDescendantsOfKind(SyntaxKind.CallExpression)) {
        if (!helpers.has(call.getExpression().getText())) continue;
        const input = call.getArguments()[0];
        if (Node.isObjectLiteralExpression(input)) input.getProperty(axis)?.remove();
      }
      for (const element of [
        ...source.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
        ...source.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
      ]) {
        if (components.has(element.getTagNameNode().getText())) element.getAttribute(axis)?.remove();
      }
      // These owners derived their axis prop from the dependency's exported types.
      for (const owner of source.getFunctions()) {
        const binding = owner.getParameters()[0]?.getNameNode();
        if (!Node.isObjectBindingPattern(binding)) continue;
        const value = binding.getElements().find((node) => node.getName() === axis);
        if (!value) continue;
        const type = owner.getParameters()[0]?.getTypeNode();
        const aliases = type?.getDescendantsOfKind(SyntaxKind.Identifier)
          .flatMap((node) => {
            const alias = source.getTypeAlias(node.getText());
            return alias ? [alias.getTypeNode()?.getText() ?? ""] : [];
          }) ?? [];
        const related = affectedFunctions.has(owner) || type?.getDescendantsOfKind(SyntaxKind.Identifier)
          .some((node) => affectedTypes.has(node.getText())) ||
          (Node.isTypeReference(type) && affectedTypes.has(type.getTypeName().getText())) ||
          [...(type ? [type.getText()] : []), ...aliases].some((text) =>
          [...imports].some((name) => new RegExp(`\\b${name}\\b`).test(text))
        );
        if (!related) continue;
        removeOwnerAxis(source, owner, axis);
      }
    }
    for (const item of [...entry.getNamedImports()]) {
      const name = item.getAliasNode()?.getText() ?? item.getName();
      if (!source.getDescendantsOfKind(SyntaxKind.Identifier).some((node) =>
        node.getText() === name && !node.getFirstAncestorByKind(SyntaxKind.ImportDeclaration)))
        item.remove();
    }
    if (!entry.getNamedImports().length && !entry.getDefaultImport()) entry.remove();
  }
}

/** Public props and DOM metadata disappear; internal expressions retain undefined semantics. */
export function removeOwnerAxis(
  source: SourceFile,
  owner: import("ts-morph").FunctionDeclaration,
  axis: string
): void {
  for (const element of [
    ...owner.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
    ...owner.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
  ]) element.getAttribute(`data-${axis}`)?.remove();
  const binding = owner.getParameters()[0]?.getNameNode();
  if (!Node.isObjectBindingPattern(binding)) return;
  const entry = binding.getElements().find((node) => node.getName() === axis);
  if (!entry) return;
  const references = entry.getNameNode().asKind(SyntaxKind.Identifier)?.findReferencesAsNodes() ?? [];
  for (const reference of references) {
    if (reference.wasForgotten() || reference === entry.getNameNode()) continue;
    const parent = reference.getParent();
    if (Node.isBinaryExpression(parent) &&
        ["===", "==", "!==", "!="].includes(parent.getOperatorToken().getText())) {
      const other = parent.getLeft() === reference ? parent.getRight() : parent.getLeft();
      if (Node.isStringLiteral(other) || Node.isNumericLiteral(other)) {
        parent.replaceWithText(parent.getOperatorToken().getText().includes("!") ? "true" : "false");
        continue;
      }
    }
    if (Node.isShorthandPropertyAssignment(parent)) parent.replaceWithText(`${axis}: undefined`);
    else reference.replaceWithText("undefined");
  }
  if (!entry.wasForgotten()) {
    binding.replaceWithText(`{ ${binding.getElements().filter((node) => node !== entry)
      .map((node) => node.getText()).join(", ")} }`);
  }
}
