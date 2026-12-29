import { Node, SyntaxKind, type ObjectLiteralExpression, type SourceFile, type TypeNode } from "ts-morph";
import type { VariantTarget } from "./add-variants";
import { assignment, classJoin, cvaDefinition, isStaticClasses, staticName } from "./component-targets";
import { manualVariantType } from "./variant-types";
import { variantDefaultEdits } from "./variant-defaults";
import { removeOwnerAxis } from "./dependency-axes";

function properties(type: TypeNode | undefined, source: SourceFile, seen = new Set<string>()): Node[] {
  if (!type) return [];
  if (Node.isTypeLiteral(type)) return type.getProperties();
  if (Node.isIntersectionTypeNode(type)) return type.getTypeNodes().flatMap((node) => properties(node, source, seen));
  if (Node.isParenthesizedTypeNode(type)) return properties(type.getTypeNode(), source, seen);
  if (!Node.isTypeReference(type)) return [];
  const name = type.getTypeName().getText();
  if (seen.has(name)) return [];
  const alias = source.getTypeAlias(name);
  if (alias) return properties(alias.getTypeNode(), source, new Set([...seen, name]));
  const iface = source.getInterface(name);
  if (iface) return iface.getProperties();
  return [];
}

/** Empty lists disable an axis rather than restoring the registry's native values. */
export function removeVariantAxis(source: SourceFile, axis: string, targets: VariantTarget[]): string[] {
  if (!targets.length) return [`${axis} (no selectable CVA target)`];
  const definitions = [...new Map(targets.map(({ call }) => {
    const definition = cvaDefinition(source, call)!;
    return [definition.declaration.getName(), definition] as const;
  })).values()];
  const names = new Set(definitions.map(({ declaration }) => declaration.getName()));
  const native = new Set(targets.flatMap(({ values }) => values.getProperties()
    .map((field) => Node.isPropertyAssignment(field) ? staticName(field.getNameNode()) : undefined)
    .filter((name): name is string => name !== undefined)));
  const calls = source.getDescendantsOfKind(SyntaxKind.CallExpression)
    .filter((call) => names.has(call.getExpression().getText()));
  const owners = new Set<import("ts-morph").FunctionDeclaration>();
  // Never silently remove a fixed internal styling branch or a computed rule.
  for (const call of calls) {
    const input = call.getArguments()[0];
    if (input && (!Node.isObjectLiteralExpression(input) ||
      input.getProperties().some(Node.isSpreadAssignment)))
      return [`${axis} (cannot remove a computed CVA input)`];
    const fixed = Node.isObjectLiteralExpression(input) ? assignment(input, axis)?.getInitializer() : undefined;
    if (fixed && (Node.isStringLiteral(fixed) || /^(true|false|\d+)$/.test(fixed.getText())))
      return [`${axis} (required by a fixed internal CVA call)`];
  }
  for (const { options } of definitions) {
    const compounds = assignment(options, "compoundVariants")?.getInitializer();
    if (compounds && (!Node.isArrayLiteralExpression(compounds) ||
      compounds.getElements().some((entry) => !Node.isObjectLiteralExpression(entry) ||
        entry.getProperties().some((field) => !Node.isPropertyAssignment(field) ||
          staticName(field.getNameNode()) === undefined))))
      return [`${axis} (cannot remove computed compound rules)`];
  }

  const manual = manualVariantType(source, axis, native);
  const domains = definitions.map(({ declaration }) => ({
    cva: declaration.getName(), removed: native, fallback: "", literal: "undefined",
  }));
  variantDefaultEdits(source, axis, domains, manual).forEach((apply) => apply());

  // Indexed public aliases such as NonNullable<VariantProps<typeof styles>["variant"]>
  // must not become an invalid index after the axis disappears.
  for (const alias of source.getTypeAliases()) {
    let type = alias.getTypeNode();
    while (Node.isParenthesizedTypeNode(type) ||
      (Node.isTypeReference(type) && ["NonNullable", "Exclude"].includes(type.getTypeName().getText()))) {
      type = Node.isParenthesizedTypeNode(type) ? type.getTypeNode() : type.getTypeArguments()[0];
    }
    if (Node.isIndexedAccessTypeNode(type) &&
      type.getIndexTypeNode().getText().replace(/['"]/g, "") === axis &&
      type.getObjectTypeNode().getDescendantsOfKind(SyntaxKind.TypeQuery)
        .some((query) => names.has(query.getExprName().getText())))
      alias.setType("undefined");
  }
  if (manual && !manual.wasForgotten()) manual.replaceWithText("undefined");

  // Locally declared prop types (including boolean props like Input.unstyled).
  for (const call of calls) {
    const owner = call.getAncestors().find((node) =>
      Node.isFunctionDeclaration(node) || Node.isArrowFunction(node) || Node.isFunctionExpression(node));
    if (!owner || !(Node.isFunctionDeclaration(owner) || Node.isArrowFunction(owner) || Node.isFunctionExpression(owner))) continue;
    const parameter = owner.getParameters()[0];
    const type = parameter?.getTypeNode();
    for (const field of properties(type, source)) {
      if (Node.isPropertySignature(field) && staticName(field.getNameNode()) === axis) {
        if (Node.isFunctionDeclaration(owner)) owners.add(owner);
        field.remove();
      }
    }
    const binding = parameter?.getNameNode();
    if (Node.isObjectBindingPattern(binding)) {
      for (const entry of binding.getElements()) {
        if (staticName(entry.getPropertyNameNode() ?? entry.getNameNode()) === axis && entry.getInitializer())
          entry.setInitializer("undefined");
      }
    }
  }

  // Materialize the remaining public domain instead of leaving VariantProps
  // tied to a CVA that may be removed entirely at the finalization step.
  for (const ref of source.getDescendantsOfKind(SyntaxKind.TypeReference).reverse()) {
    if (ref.wasForgotten() || ref.getTypeName().getText() !== "VariantProps") continue;
    const query = ref.getTypeArguments()[0];
    if (!Node.isTypeQuery(query) || !names.has(query.getExprName().getText())) continue;
    const definition = definitions.find(({ declaration }) => declaration.getName() === query.getExprName().getText())!;
    const variants = assignment(definition.options, "variants")?.getInitializer();
    if (!Node.isObjectLiteralExpression(variants)) continue;
    if (variants.getProperties().length > 1) {
      // Keep the relationship to the CVA for later edits/removals of other axes.
      // Only the disabled axis becomes unavailable to callers.
      ref.replaceWithText(`(Omit<${ref.getText()}, ${JSON.stringify(axis)}> & { ${JSON.stringify(axis)}?: undefined })`);
      continue;
    }
    const fields = variants.getProperties().flatMap((field) => {
      if (!Node.isPropertyAssignment(field)) return [];
      const name = staticName(field.getNameNode());
      const values = field.getInitializer();
      if (!name || !Node.isObjectLiteralExpression(values)) return [];
      const keys = values.getProperties().flatMap((entry) => Node.isPropertyAssignment(entry) ? [staticName(entry.getNameNode())] : []);
      const domain = name === axis ? "undefined" : keys.map((key) =>
        key === "true" || key === "false" ? key : JSON.stringify(key)).join(" | ") || "undefined";
      return [`${JSON.stringify(name)}?: ${domain}${name === axis ? "" : " | null"}`];
    });
    ref.replaceWithText(`{ ${fields.join("; ")} }`);
  }
  for (const { options } of definitions) {
    const variants = assignment(options, "variants")?.getInitializer();
    if (Node.isObjectLiteralExpression(variants)) assignment(variants, axis)?.remove();
    const defaults = assignment(options, "defaultVariants")?.getInitializer();
    if (Node.isObjectLiteralExpression(defaults)) assignment(defaults, axis)?.remove();
    const compounds = assignment(options, "compoundVariants")?.getInitializer();
    if (Node.isArrayLiteralExpression(compounds)) {
      for (const rule of compounds.getElements().reverse()) {
        if (Node.isObjectLiteralExpression(rule) && assignment(rule, axis)) compounds.removeElement(rule);
      }
    }
  }
  for (const call of calls) {
    const input = call.getArguments()[0];
    if (Node.isObjectLiteralExpression(input)) input.getProperty(axis)?.remove();
  }
  for (const owner of owners) {
    const binding = owner.getParameters()[0]?.getNameNode();
    if (Node.isObjectBindingPattern(binding) && binding.getElements().some((entry) => entry.getName() === axis)) {
      removeOwnerAxis(source, owner, axis);
    }
  }
  return [];
}

function booleanLiteral(node: Node | undefined) {
  if (Node.isStringLiteral(node))
    return node.getLiteralText() === "true" || node.getLiteralText() === "false"
      ? node.getLiteralText()
      : undefined;
  return node && (node.getText() === "true" || node.getText() === "false")
    ? node.getText()
    : undefined;
}

/** Lower a CVA with only boolean axes left to a small helper function. */
function lowerBooleanCva(
  source: SourceFile,
  declaration: NonNullable<ReturnType<SourceFile["getVariableDeclarations"]>[number]>,
  base: Node,
  options: ObjectLiteralExpression,
  variants: ObjectLiteralExpression
): string | undefined {
  if (!isStaticClasses(source, base)) return undefined;
  const compounds = assignment(options, "compoundVariants")?.getInitializer();
  if (Node.isArrayLiteralExpression(compounds) && compounds.getElements().length)
    return undefined;
  const defaults = assignment(options, "defaultVariants")?.getInitializer();
  if (defaults && !Node.isObjectLiteralExpression(defaults)) return undefined;
  const axes: { name: string; keys: Map<string, string> }[] = [];
  for (const property of variants.getProperties()) {
    if (!Node.isPropertyAssignment(property)) return undefined;
    const name = staticName(property.getNameNode());
    const values = property.getInitializer();
    if (!name || !Node.isObjectLiteralExpression(values)) return undefined;
    const keys = new Map<string, string>();
    for (const entry of values.getProperties()) {
      if (!Node.isPropertyAssignment(entry)) return undefined;
      const key = staticName(entry.getNameNode());
      if (key !== "true" && key !== "false") return undefined;
      if (!isStaticClasses(source, entry.getInitializer())) return undefined;
      keys.set(key, entry.getInitializerOrThrow().getText());
    }
    if (!keys.size) return undefined;
    axes.push({ name, keys });
  }
  if (!axes.length) return undefined;

  const name = declaration.getName();
  const references = source.getDescendantsOfKind(SyntaxKind.Identifier).filter((node) =>
    node.getText() === name && node !== declaration.getNameNode());
  if (references.some((node) => {
    const parent = node.getParent();
    return !(Node.isCallExpression(parent) && parent.getExpression() === node) &&
      !Node.isExportSpecifier(parent) &&
      !Node.isTypeQuery(parent);
  }))
    return undefined;
  if (!source.getImportDeclarations().some((entry) =>
    entry.getNamedImports().some((item) => item.getName() === "cn")))
    source.addImportDeclaration({ namedImports: ["cn"], moduleSpecifier: "cn" });

  const accessor = (axis: string) => `props?.[${JSON.stringify(axis)}]`;
  const args = [base.getText()];
  for (const axis of axes) {
    const current = accessor(axis.name);
    const isTrue = `${current} === true`;
    const isFalse = `${current} === false`;
    const trueClasses = axis.keys.get("true") ?? '""';
    const falseClasses = axis.keys.get("false") ?? '""';
    const rawDefault = Node.isObjectLiteralExpression(defaults)
      ? assignment(defaults, axis.name)?.getInitializer()
      : undefined;
    const fallback = booleanLiteral(rawDefault);
    if (fallback === "true") {
      args.push(`(${isFalse} ? ${falseClasses} : ${current} === null ? "" : ${trueClasses})`);
    } else if (fallback === "false") {
      args.push(`(${isTrue} ? ${trueClasses} : ${current} === null ? "" : ${falseClasses})`);
    } else {
      args.push(`(${isTrue} ? ${trueClasses} : ${isFalse} ? ${falseClasses} : "")`);
    }
  }
  args.push("props?.[\"class\"]", "props?.[\"className\"]");
  const fields = axes.map((axis) => `${JSON.stringify(axis.name)}?: boolean | null`);
  fields.push("class?: string", "className?: string");
  declaration.setInitializer(
    `(props?: { ${fields.join("; ")} }) => cn(${args.join(", ")})`
  );
  return undefined;
}

/** Inline static bases once every axis has been removed. No CVA helper is needed. */
export function flattenEmptyCvas(source: SourceFile): string[] {
  const warnings: string[] = [];
  for (const declaration of source.getVariableDeclarations()) {
    if (declaration.wasForgotten()) continue;
    const initial = declaration.getInitializer();
    if (!Node.isCallExpression(initial) || initial.getExpression().getText() !== "cva") continue;
    const [base, options] = initial.getArguments();
    if (!base || !Node.isObjectLiteralExpression(options)) continue;
    const variants = assignment(options, "variants")?.getInitializer();
    if (!Node.isObjectLiteralExpression(variants)) continue;
    if (variants.getProperties().length) {
      const warning = lowerBooleanCva(source, declaration, base, options, variants);
      if (warning) warnings.push(warning);
      continue;
    }
    const name = declaration.getName();
    if (!isStaticClasses(source, base)) {
      warnings.push(`${name} (cannot inline a dynamic CVA base)`);
      continue;
    }
    const references = source.getDescendantsOfKind(SyntaxKind.Identifier).filter((node) =>
      node.getText() === name && node !== declaration.getNameNode());
    if (references.some((node) => {
      const parent = node.getParent();
      return !(Node.isCallExpression(parent) && parent.getExpression() === node) && !Node.isExportSpecifier(parent);
    })) {
      warnings.push(`${name} (cannot inline an indirect CVA reference)`);
      continue;
    }
    const compounds = assignment(options, "compoundVariants")?.getInitializer();
    const extra: string[] = [];
    let dynamicCompound = false;
    if (Node.isArrayLiteralExpression(compounds)) {
      for (const rule of compounds.getElements()) {
        if (Node.isObjectLiteralExpression(rule)) {
          const classes = assignment(rule, "class") ?? assignment(rule, "className");
          if (classes) {
            if (!isStaticClasses(source, classes.getInitializer())) dynamicCompound = true;
            extra.push(classes.getInitializerOrThrow().getText());
          }
        }
      }
    }
    if (dynamicCompound) {
      warnings.push(`${name} (cannot inline dynamic compound classes)`);
      continue;
    }
    const exported = references.some((ref) => Node.isExportSpecifier(ref.getParent()));
    for (const ref of references) {
      const parent = ref.getParent();
      if (Node.isExportSpecifier(parent)) continue;
      if (!Node.isCallExpression(parent)) continue;
      const input = parent.getArguments()[0];
      const caller = Node.isObjectLiteralExpression(input)
        ? ["class", "className"].flatMap((key) => {
            const field = input.getProperty(key);
            return Node.isShorthandPropertyAssignment(field) ? [key] :
              Node.isPropertyAssignment(field) ? [field.getInitializerOrThrow().getText()] : [];
          })
        : [];
      const args = [base.getText(), ...extra, ...caller];
      const replacement = args.length === 1 ? args[0]! : `cn(${args.join(", ")})`;
      if (args.length > 1 && !source.getImportDeclarations().some((entry) => entry.getNamedImports().some((item) => item.getName() === "cn"))) {
        source.addImportDeclaration({ namedImports: ["cn"], moduleSpecifier: "cn" });
      }
      const wrapper = parent.getParent();
      if (classJoin(wrapper) && wrapper.getArguments().length === 1 &&
        (args.length > 1 || classJoin(base)))
        wrapper.replaceWithText(replacement);
      else parent.replaceWithText(replacement);
    }
    if (exported) {
      if (!source.getImportDeclarations().some((entry) =>
        entry.getNamedImports().some((item) => item.getName() === "cn"))) {
        source.addImportDeclaration({ namedImports: ["cn"], moduleSpecifier: "cn" });
      }
      declaration.setInitializer(
        `(_props?: { class?: string; className?: string }) => cn(${[
          base.getText(), ...extra, "_props?.class", "_props?.className",
        ].join(", ")})`
      );
    } else declaration.remove();
  }
  for (const entry of source.getImportDeclarations()) {
    if (entry.getModuleSpecifierValue() !== "class-variance-authority") continue;
    for (const item of entry.getNamedImports()) {
      const name = item.getAliasNode()?.getText() ?? item.getName();
      if (!source.getDescendantsOfKind(SyntaxKind.Identifier).some((node) =>
        node.getText() === name && !node.getFirstAncestorByKind(SyntaxKind.ImportDeclaration)))
        item.remove();
    }
    if (!entry.getNamedImports().length && !entry.getDefaultImport()) entry.remove();
  }
  return warnings;
}
