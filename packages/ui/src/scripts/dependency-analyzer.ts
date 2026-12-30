import path from "node:path";
import ts from "typescript";
import type {
  ComponentDependency,
  ComponentDependencyUse,
} from "../registry/component-dependencies";
import { analyzeComponentSource } from "./capability-analyzer";

const nameOf = (node: ts.PropertyName | ts.BindingName | undefined) =>
  node && (ts.isIdentifier(node) || ts.isStringLiteral(node))
    ? node.text
    : undefined;
const cleanPath = (value: string) =>
  value.replace(/\\/g, "/").replace(/\.[jt]sx?$/, "");
const binds = (name: ts.BindingName, local: string): boolean =>
  ts.isIdentifier(name)
    ? name.text === local
    : name.elements.some(
        (entry) => ts.isBindingElement(entry) && binds(entry.name, local)
      );
const unwrap = (node: ts.Expression | undefined): ts.Expression | undefined =>
  node &&
  (ts.isAsExpression(node) ||
    ts.isParenthesizedExpression(node) ||
    ts.isTypeAssertionExpression(node))
    ? unwrap(node.expression)
    : node;

/** Inspect actual references. An unused import or an InputProps reference is not a render. */
export function analyzeComponentDependencies({
  fileName,
  sourcePath,
  text,
  registryPaths,
}: {
  fileName: string;
  sourcePath: string;
  text: string;
  registryPaths: Record<string, string>;
}): ComponentDependency[] {
  const source = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const nodes: ts.Node[] = [];
  const collect = (node: ts.Node) => {
    nodes.push(node);
    node.forEachChild(collect);
  };
  collect(source);
  const paths = new Map(
    Object.entries(registryPaths).map(([id, value]) => [cleanPath(value), id])
  );
  const imports = new Map<
    string,
    { component: string; symbol: string; typeOnly: boolean }
  >();
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    )
      continue;
    const specifier = statement.moduleSpecifier.text;
    const resolved = specifier.startsWith("@rlzee/ui/")
      ? specifier.slice("@rlzee/ui/".length)
      : specifier.startsWith(".")
      ? path.posix.normalize(
          path.posix.join(
            path.posix.dirname(sourcePath.replace(/\\/g, "/")),
            specifier
          )
        )
      : "";
    const component = paths.get(cleanPath(resolved));
    if (!component || cleanPath(resolved) === cleanPath(sourcePath)) continue;
    const clause = statement.importClause;
    if (clause?.name)
      imports.set(clause.name.text, {
        component,
        symbol: "default",
        typeOnly: clause.isTypeOnly,
      });
    const bindings = clause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings))
      for (const item of bindings.elements)
        imports.set(item.name.text, {
          component,
          symbol: item.propertyName?.text ?? item.name.text,
          typeOnly: !!clause?.isTypeOnly || item.isTypeOnly,
        });
    else if (bindings && ts.isNamespaceImport(bindings))
      imports.set(bindings.name.text, {
        component,
        symbol: "*",
        typeOnly: !!clause?.isTypeOnly,
      });
  }
  const owners = new Map<string, string>();
  for (const node of nodes) {
    if (
      !ts.isCallExpression(node) ||
      node.expression.getText(source) !== "Object.assign"
    )
      continue;
    const [root, parts] = node.arguments;
    if (root && ts.isIdentifier(root)) owners.set(root.text, "Root");
    if (parts && ts.isObjectLiteralExpression(parts))
      for (const field of parts.properties) {
        const key = nameOf(field.name);
        const value = ts.isPropertyAssignment(field)
          ? field.initializer
          : ts.isShorthandPropertyAssignment(field)
          ? field.name
          : undefined;
        if (key && value && ts.isIdentifier(value)) owners.set(value.text, key);
      }
  }
  const functions = nodes.flatMap<{
    name: string;
    node: ts.FunctionLikeDeclaration;
  }>((node) =>
    ts.isFunctionDeclaration(node) && node.name
      ? [{ name: node.name.text, node }]
      : ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.initializer &&
        (ts.isArrowFunction(node.initializer) ||
          ts.isFunctionExpression(node.initializer))
      ? [{ name: node.name.text, node: node.initializer }]
      : []
  );
  if (!owners.size) {
    const root = functions.find(({ name }) => /^[A-Z]/.test(name));
    if (root) owners.set(root.name, "Root");
  }
  const slug = paths.get(cleanPath(sourcePath)) ?? "";
  const parts = analyzeComponentSource({ fileName, text, slug }).parts;
  const edges = new Map<string, ComponentDependencyUse[]>();
  const add = (
    node: ts.Node,
    local: string,
    kind: ComponentDependencyUse["kind"],
    suffix = "",
    props: string[] = []
  ) => {
    const imported = imports.get(local);
    if (!imported || (imported.typeOnly && kind !== "types")) return;
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (
        ts.isFunctionDeclaration(parent) ||
        ts.isArrowFunction(parent) ||
        ts.isFunctionExpression(parent)
      ) {
        if (parent.parameters.some((parameter) => binds(parameter.name, local)))
          return;
      }
    }
    const owner = functions
      .filter(({ node: fn }) => fn.pos <= node.pos && fn.end >= node.end)
      .sort((a, b) => a.node.end - a.node.pos - (b.node.end - b.node.pos))
      .find(({ name }) => owners.has(name));
    const part = owner
      ? owners.get(owner.name)
      : ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)
      ? owners.get(node.name.text)
      : undefined;
    const use: ComponentDependencyUse = {
      kind,
      symbol:
        imported.symbol === "*"
          ? suffix.replace(/^\./, "")
          : `${imported.symbol}${suffix}`,
      ...(part ? { part } : {}),
      ...(part && parts.find(({ name }) => name === part)?.slot
        ? { slot: parts.find(({ name }) => name === part)!.slot }
        : {}),
      ...(props.length ? { props: [...new Set(props)].sort() } : {}),
    };
    const uses = edges.get(imported.component) ?? [];
    if (!uses.some((entry) => JSON.stringify(entry) === JSON.stringify(use)))
      uses.push(use);
    edges.set(imported.component, uses);
  };
  const reference = (expression: ts.Node) => {
    const segments = expression.getText(source).split(".");
    return {
      local: segments[0]!,
      suffix: segments.length > 1 ? `.${segments.slice(1).join(".")}` : "",
    };
  };
  for (const node of nodes) {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const { local, suffix } = reference(node.tagName);
      const props = node.attributes.properties
        .filter(ts.isJsxAttribute)
        .map((field) => field.name.getText(source));
      add(
        node,
        local,
        "render",
        suffix,
        props.filter(
          (name) =>
            !["className", "children", "ref"].includes(name) &&
            !name.startsWith("data-")
        )
      );
    } else if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      (ts.isIdentifier(node.initializer) ||
        ts.isPropertyAccessExpression(node.initializer))
    ) {
      const { local, suffix } = reference(node.initializer);
      const imported = imports.get(local);
      if (
        imported &&
        (/^[A-Z]/.test(imported.symbol) ||
          (imported.symbol === "*" && /^\.[A-Z]/.test(suffix)))
      )
        add(node, local, "render", suffix);
    } else if (ts.isCallExpression(node)) {
      const { local, suffix } = reference(node.expression);
      const imported = imports.get(local);
      if (imported && /Variants$/.test(imported.symbol + suffix)) {
        const options = unwrap(node.arguments[0]);
        const props =
          options && ts.isObjectLiteralExpression(options)
            ? options.properties.flatMap((field) => {
                if (
                  ts.isPropertyAssignment(field) &&
                  field.initializer.kind === ts.SyntaxKind.NullKeyword
                )
                  return [];
                const name = nameOf(field.name);
                return name ? [name] : [];
              })
            : [];
        add(
          node,
          local,
          "variants",
          suffix,
          props.filter((name) => name !== "className")
        );
      }
      if (
        /(?:^|\.)createElement$/.test(node.expression.getText(source)) &&
        node.arguments[0]
      ) {
        const ref = reference(node.arguments[0]);
        add(node, ref.local, "render", ref.suffix);
      }
    } else if (ts.isTypeReferenceNode(node) || ts.isTypeQueryNode(node)) {
      const { local, suffix } = reference(
        ts.isTypeReferenceNode(node) ? node.typeName : node.exprName
      );
      const index = ts.isIndexedAccessTypeNode(node.parent)
        ? node.parent.indexType
        : undefined;
      const props =
        index &&
        ts.isLiteralTypeNode(index) &&
        ts.isStringLiteral(index.literal)
          ? [index.literal.text]
          : [];
      add(node, local, "types", suffix, props);
    } else if (ts.isIdentifier(node) && imports.has(node.text)) {
      if (/Variants$/.test(imports.get(node.text)!.symbol)) continue;
      for (
        let parent: ts.Node | undefined = node.parent;
        parent && !ts.isSourceFile(parent);
        parent = parent.parent
      ) {
        if (
          (ts.isJsxAttribute(parent) &&
            parent.name.getText(source) === "className") ||
          (ts.isPropertyAssignment(parent) &&
            nameOf(parent.name) === "className") ||
          (ts.isCallExpression(parent) &&
            /^(cn|clsx|cva)$/.test(parent.expression.getText(source)))
        ) {
          add(node, node.text, "classes");
          break;
        }
        if (
          ts.isTypeNode(parent) ||
          ts.isImportDeclaration(parent) ||
          ts.isJsxOpeningElement(parent) ||
          ts.isJsxSelfClosingElement(parent)
        )
          break;
      }
    }
  }
  return [...edges]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([component, uses]) => ({ component, uses }));
}
