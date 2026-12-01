import { Node, type ObjectLiteralExpression, type SourceFile } from "ts-morph";
import { assignment, cvaDefinition, discoverStyleTargets, findCvaUses, staticName } from "./component-targets";
import { manualVariantType } from "./variant-types";
import { variantDefaultEdits, type RemovedDomain } from "./variant-defaults";

/** Change public defaults, never explicit JSX usages or internal fixed variants. */
export function applyPresetVariantDefaults(
  source: SourceFile,
  componentId: string,
  defaults?: Record<string, string>
): string[] {
  const skipped: string[] = [];
  if (!defaults) return skipped;
  const targets = discoverStyleTargets(source, componentId);
  for (const [axis, value] of Object.entries(defaults)) {
    const definitions = new Map<string, {
      options: ObjectLiteralExpression;
      values: string[];
    }>();
    for (const target of targets.values()) {
      for (const call of findCvaUses(source, target.classes)) {
        const input = call.getArguments()[0];
        if (!Node.isObjectLiteralExpression(input)) continue;
        const argument = input.getProperties().find((entry) =>
          (Node.isPropertyAssignment(entry) || Node.isShorthandPropertyAssignment(entry)) &&
          staticName(entry.getNameNode()) === axis
        );
        // A public consumer forwards the prop; a fixed literal does not.
        if (!argument || (Node.isPropertyAssignment(argument) &&
          !Node.isIdentifier(argument.getInitializer()))) continue;
        const definition = cvaDefinition(source, call);
        const variants = definition && assignment(definition.options, "variants")?.getInitializer();
        const values = Node.isObjectLiteralExpression(variants)
          ? assignment(variants, axis)?.getInitializer() : undefined;
        if (!definition || !Node.isObjectLiteralExpression(values)) continue;
        definitions.set(definition.declaration.getName(), {
          options: definition.options,
          values: values.getProperties().flatMap((entry) =>
            Node.isPropertyAssignment(entry) ? [staticName(entry.getNameNode()) ?? ""] : []
          ),
        });
      }
    }
    if (!definitions.size || [...definitions.values()].some((entry) => !entry.values.includes(value))) {
      skipped.push(`${axis}.default (unknown value or no selectable CVA target)`);
      continue;
    }
    const domains: RemovedDomain[] = [];
    const changes: (() => void)[] = [];
    let supported = true;
    for (const [cva, definition] of definitions) {
      const property = definition.options.getProperty("defaultVariants");
      const object = Node.isPropertyAssignment(property) ? property.getInitializer() : undefined;
      if (property && (!Node.isObjectLiteralExpression(object) ||
        object.getProperties().some((entry) => !Node.isPropertyAssignment(entry) || Node.isComputedPropertyName(entry.getNameNode())))) {
        supported = false;
        break;
      }
      const entry = Node.isObjectLiteralExpression(object) ? assignment(object, axis) : undefined;
      if (entry && !Node.isStringLiteral(entry.getInitializer()) &&
        !["true", "false", "null"].includes(entry.getInitializer()?.getText() ?? "") &&
        !Node.isNumericLiteral(entry.getInitializer())) {
        supported = false;
        break;
      }
      const typed = definition.values.every((value) => value === "true" || value === "false") ||
        definition.values.every((value) => value.trim() !== "" && Number.isFinite(Number(value)));
      const literal = typed ? value : JSON.stringify(value);
      domains.push({ cva, removed: new Set(definition.values), fallback: value, literal });
      changes.push(() => {
        if (entry) entry.setInitializer(literal);
        else if (Node.isObjectLiteralExpression(object)) object.addPropertyAssignment({ name: JSON.stringify(axis), initializer: literal });
        else definition.options.addPropertyAssignment({
          name: "defaultVariants", initializer: `{ ${JSON.stringify(axis)}: ${literal} }`,
        });
      });
    }
    if (!supported) {
      skipped.push(`${axis}.default (cannot update a computed default)`);
      continue;
    }
    // This updates typed destructuring/context defaults, not conditionals or lists.
    const native = new Set([...definitions.values()].flatMap((definition) => definition.values));
    changes.push(...variantDefaultEdits(source, axis, domains, manualVariantType(source, axis, native), true));
    changes.forEach((change) => change());
  }
  return skipped;
}
