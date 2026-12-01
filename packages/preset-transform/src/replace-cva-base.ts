import { Node, SyntaxKind, VariableDeclarationKind, type SourceFile } from "ts-morph";
import { classJoin, isStaticClasses } from "./component-targets";

/**
 * Keep named CVA bases at their authored declaration. A shared constant is cloned
 * for this part rather than changing the sibling components that still use it.
 * The caller has already proven that the complete base is static.
 */
export function replaceNamedCvaBase(
  source: SourceFile,
  reference: Node,
  classes: string,
  part: string
): boolean {
  if (!Node.isIdentifier(reference) || !isStaticClasses(source, reference)) return false;
  const declaration = source.getVariableDeclaration(reference.getText());
  const initializer = declaration?.getInitializer();
  if (!declaration || !initializer ||
    declaration.getVariableStatement()?.getDeclarationKind() !== VariableDeclarationKind.Const)
    return false;

  const shared = source.getDescendantsOfKind(SyntaxKind.Identifier).some((node) => {
    if (node.getText() !== reference.getText() || node === reference || node === declaration.getNameNode())
      return false;
    // Exporting the constant (including under an alias) should expose its new
    // classes too; it is not another local styling consumer.
    const parent = node.getParent();
    return !(Node.isExportSpecifier(parent) && parent.getNameNode() === node);
  });
  const literal = JSON.stringify(classes);
  const replacement = classJoin(initializer)
    ? `${initializer.getExpression().getText()}(${literal})`
    : Node.isArrayLiteralExpression(initializer) ? `[${literal}]` : literal;

  if (shared) {
    const statement = declaration.getVariableStatement()!;
    const names = new Set(source.getDescendantsOfKind(SyntaxKind.Identifier).map((node) => node.getText()));
    let name = `${declaration.getName()}For${part}`;
    while (names.has(name)) name += "_";
    source.insertVariableStatement(source.getStatements().indexOf(statement) + 1, {
      declarationKind: VariableDeclarationKind.Const,
      declarations: [{ name, initializer: replacement }],
    });
    reference.replaceWithText(name);
  } else if (Node.isIdentifier(initializer)) {
    return replaceNamedCvaBase(source, initializer, classes, part);
  } else {
    initializer.replaceWithText(replacement);
  }
  return true;
}
