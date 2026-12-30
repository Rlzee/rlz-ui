import {
  Node,
  SyntaxKind,
  VariableDeclarationKind,
  type SourceFile,
} from "ts-morph";
import type { PresetVariantValue } from "@rlzee/registry";
import {
  classJoin,
  discoverStyleTargets,
  findCvaUses,
  isStaticClasses,
  staticName,
} from "./component-targets";
import { isNewValue } from "./add-variants";

/** Give an ordinary styled part a CVA without changing its native appearance. */
export function createVariantAxis(
  source: SourceFile,
  targets: ReturnType<typeof discoverStyleTargets>,
  axis: string,
  values: PresetVariantValue[]
): boolean {
  if (
    !isNewValue(axis) ||
    !values.length ||
    values.some(({ value }) => !isNewValue(value)) ||
    new Set(values.map(({ value }) => value)).size !== values.length
  )
    return false;
  const parts = new Set(
    values.flatMap((value) => Object.keys(value.partClasses ?? {}))
  );
  const defaultPart = targets.get("Root")?.classes
    ? "Root"
    : targets.get("Popup")?.classes
    ? "Popup"
    : [...targets].find(([, target]) => target.classes)?.[0];
  if (!defaultPart) return false;
  parts.add(defaultPart);
  const plans = [...parts].map((part) => {
    const expression = targets.get(part)?.classes;
    if (!expression || findCvaUses(source, expression).length) return undefined;
    if (!classJoin(expression) && !isStaticClasses(source, expression))
      return undefined;
    const owner =
      expression
        .getAncestors()
        .find(
          (node) =>
            Node.isFunctionDeclaration(node) && node.getParent() === source
        ) ??
      expression
        .getAncestors()
        .find(
          (node) =>
            Node.isFunctionDeclaration(node) ||
            Node.isArrowFunction(node) ||
            Node.isFunctionExpression(node)
        );
    if (
      !owner ||
      !(
        Node.isFunctionDeclaration(owner) ||
        Node.isArrowFunction(owner) ||
        Node.isFunctionExpression(owner)
      )
    )
      return undefined;
    const parameter = owner.getParameters()[0];
    const binding = parameter?.getNameNode();
    if (!parameter?.getTypeNode() || !Node.isObjectBindingPattern(binding))
      return undefined;
    const existingAxis = binding
      .getElements()
      .find(
        (entry) =>
          staticName(entry.getPropertyNameNode() ?? entry.getNameNode()) ===
          axis
      );
    if (existingAxis && !Node.isIdentifier(existingAxis.getNameNode()))
      return undefined;
    return { part, expression, owner, parameter, binding, existingAxis };
  });
  if (plans.some((plan) => !plan)) return false;
  // The shared transformer recognizes the canonical imported helper names.
  for (const name of ["cva", "VariantProps"]) {
    const occurrences = source
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .filter((node) => node.getText() === name);
    if (
      occurrences.length &&
      !source
        .getImportDeclarations()
        .some(
          (entry) =>
            entry.getModuleSpecifierValue() === "class-variance-authority" &&
            entry
              .getNamedImports()
              .some((item) => item.getName() === name && !item.getAliasNode())
        )
    )
      return false;
  }
  let cvaImport = source
    .getImportDeclarations()
    .find(
      (entry) =>
        entry.getModuleSpecifierValue() === "class-variance-authority" &&
        !entry.isTypeOnly()
    );
  if (!cvaImport)
    cvaImport = source.addImportDeclaration({
      moduleSpecifier: "class-variance-authority",
    });
  for (const name of ["cva", "VariantProps"])
    if (!cvaImport.getNamedImports().some((item) => item.getName() === name))
      cvaImport.addNamedImport({ name, isTypeOnly: name === "VariantProps" });

  const identifiers = new Set(
    source
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .map((node) => node.getText())
  );
  const unique = (base: string) => {
    let name = base;
    while (identifiers.has(name)) name += "_";
    identifiers.add(name);
    return name;
  };
  const styledOwners = new Map<string, string>();
  for (const plan of plans) {
    const { expression, owner, parameter, binding, part, existingAxis } = plan!;
    const name = unique(`preset${part.replace(/\W/g, "")}Variants`);
    const local = existingAxis?.getName() ?? unique(`__preset_${axis}`);
    // A dependent CVA (Textarea -> Input, for example) retains its own native
    // default. Only the new local CVA consumes the newly defined public domain.
    if (existingAxis) {
      const importedHelpers = new Set(
        source.getImportDeclarations().flatMap((entry) =>
          entry
            .getNamedImports()
            .filter((item) => /Variants$/.test(item.getName()))
            .map((item) => item.getAliasNode()?.getText() ?? item.getName())
        )
      );
      for (const call of owner.getDescendantsOfKind(
        SyntaxKind.CallExpression
      )) {
        if (!importedHelpers.has(call.getExpression().getText())) continue;
        const options = call.getArguments()[0];
        if (Node.isObjectLiteralExpression(options))
          options.getProperty(axis)?.remove();
      }
    }
    const args = classJoin(expression)
      ? expression.getArguments()
      : [expression];
    const base = args
      .filter((argument) => isStaticClasses(source, argument))
      .map((argument) => argument.getText());
    const forwarded = args
      .filter((argument) => !isStaticClasses(source, argument))
      .map((argument) => argument.getText());
    const statement =
      owner.getAncestors().find((node) => node.getParent() === source) ?? owner;
    const index = source
      .getStatements()
      .findIndex((node) => node === statement);
    source.insertVariableStatement(Math.max(0, index), {
      declarationKind: VariableDeclarationKind.Const,
      declarations: [
        {
          name,
          initializer: `cva([${base.join(
            ", "
          )}], { variants: { ${JSON.stringify(axis)}: { ${values
            .map(({ value }) => `${JSON.stringify(value)}: ""`)
            .join(", ")} } } })`,
        },
      ],
    });
    const remaining = binding
      .getElements()
      .filter((entry) => entry !== existingAxis);
    const entries = remaining.map((entry) => entry.getText());
    const rest = remaining.findIndex((entry) => entry.getDotDotDotToken());
    entries.splice(
      rest < 0 ? entries.length : rest,
      0,
      `${JSON.stringify(axis)}: ${local}`
    );
    binding.replaceWithText(`{ ${entries.join(", ")} }`);
    parameter.setType(
      `Omit<${parameter.getTypeNodeOrThrow().getText()}, ${JSON.stringify(
        axis
      )}> & VariantProps<typeof ${name}>`
    );
    if (Node.isFunctionDeclaration(owner) && owner.getName())
      styledOwners.set(owner.getName()!, name);
    const call = `${name}({ ${JSON.stringify(axis)}: ${local} })`;
    const text = classJoin(expression)
      ? `${expression.getExpression().getText()}(${[call, ...forwarded].join(
          ", "
        )})`
      : call;
    expression.replaceWithText(
      Node.isJsxAttribute(expression.getParent()) ? `{${text}}` : text
    );
  }
  // Composed public roots (e.g. Checkbox -> CheckboxRoot) forward this prop
  // through their rest object; their public type must expose it as well.
  for (const owner of source.getFunctions()) {
    if (styledOwners.has(owner.getName() ?? "")) continue;
    const parameter = owner.getParameters()[0];
    const binding = parameter?.getNameNode();
    if (!parameter?.getTypeNode() || !Node.isObjectBindingPattern(binding))
      continue;
    const rest = binding
      .getElements()
      .find((entry) => entry.getDotDotDotToken())
      ?.getName();
    if (!rest) continue;
    const forwarded = owner
      .getDescendants()
      .find(
        (node) =>
          (Node.isJsxOpeningElement(node) ||
            Node.isJsxSelfClosingElement(node)) &&
          styledOwners.has(node.getTagNameNode().getText()) &&
          node
            .getAttributes()
            .some(
              (attribute) =>
                Node.isJsxSpreadAttribute(attribute) &&
                attribute.getExpression().getText() === rest
            )
      );
    if (
      !forwarded ||
      !(
        Node.isJsxOpeningElement(forwarded) ||
        Node.isJsxSelfClosingElement(forwarded)
      )
    )
      continue;
    const name = styledOwners.get(forwarded.getTagNameNode().getText())!;
    parameter.setType(
      `Omit<${parameter.getTypeNodeOrThrow().getText()}, ${JSON.stringify(
        axis
      )}> & VariantProps<typeof ${name}>`
    );
  }
  return true;
}
