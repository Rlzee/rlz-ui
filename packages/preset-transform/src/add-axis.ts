import { Node, SyntaxKind, type SourceFile } from "ts-morph";
import {
  assignment,
  cvaDefinition,
  discoverStyleTargets,
  findCvaUses,
} from "./component-targets";
import { infersVariantType } from "./variant-types";
import { isNewValue } from "./add-variants";

/** Add an axis only when one rendered CVA unambiguously owns its inferred props. */
export function addVariantAxis(
  source: SourceFile,
  targets: ReturnType<typeof discoverStyleTargets>,
  axis: string,
  value: string
): boolean {
  if (
    !/^[a-z][A-Za-z0-9_]*$/.test(axis) ||
    Object.hasOwn(Object.prototype, axis) ||
    !isNewValue(value)
  )
    return false;
  const primary = targets.get("Root") ?? targets.get("Popup");
  const uses = primary
    ? findCvaUses(source, primary.classes)
    : [...targets.values()].flatMap((target) =>
        findCvaUses(source, target.classes)
      );
  if (uses.length !== 1) return false;
  const call = uses[0]!;
  const definition = cvaDefinition(source, call);
  const options = call.getArguments()[0];
  if (!definition || !Node.isObjectLiteralExpression(options)) return false;
  const variants = assignment(definition.options, "variants")?.getInitializer();
  if (
    !Node.isObjectLiteralExpression(variants) ||
    variants.getProperty(axis) ||
    options.getProperty(axis) ||
    options.getProperties().some((entry) => Node.isSpreadAssignment(entry))
  )
    return false;
  // A shared definition or a handwritten prop type needs explicit targeting.
  if (
    source
      .getDescendantsOfKind(SyntaxKind.CallExpression)
      .filter(
        (entry) =>
          entry.getExpression().getText() === definition.declaration.getName()
      ).length !== 1
  )
    return false;
  const owner = call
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
    return false;
  const binding = owner.getParameters()[0]?.getNameNode();
  if (!Node.isObjectBindingPattern(binding)) return false;
  const inferred = infersVariantType(source, call, axis, value);
  const parameter = owner.getParameters()[0]!;
  const type = parameter.getTypeNode();
  const filteredInference = type
    ?.getDescendantsOfKind(SyntaxKind.TypeQuery)
    .some(
      (query) =>
        query.getExprName().getText() === definition.declaration.getName()
    );
  if (!inferred && !filteredInference) return false;
  if (
    binding
      .getElements()
      .some(
        (entry) =>
          (entry.getPropertyNameNode() ?? entry.getNameNode())
            .getText()
            .replace(/["']/g, "") === axis
      )
  )
    return false;

  const identifiers = new Set(
    source
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .map((node) => node.getText())
  );
  let local = `__preset_${axis}`;
  while (identifiers.has(local)) local += "_";
  const entries = binding.getElements().map((entry) => entry.getText());
  const rest = binding
    .getElements()
    .findIndex((entry) => entry.getDotDotDotToken());
  entries.splice(
    rest < 0 ? entries.length : rest,
    0,
    `${JSON.stringify(axis)}: ${local}`
  );
  binding.replaceWithText(`{ ${entries.join(", ")} }`);
  if (!inferred)
    parameter.setType(
      `(${type!.getText()}) & Pick<VariantProps<typeof ${definition.declaration.getName()}>, ${JSON.stringify(
        axis
      )}>`
    );
  options.addPropertyAssignment({
    name: JSON.stringify(axis),
    initializer: local,
  });
  variants.addPropertyAssignment({
    name: JSON.stringify(axis),
    initializer: "{}",
  });
  return true;
}
