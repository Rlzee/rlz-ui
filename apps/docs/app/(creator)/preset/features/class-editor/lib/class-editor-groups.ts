export const CLASS_GROUPS = [
  "Layout",
  "Sizing",
  "Spacing",
  "Typography",
  "Colors & backgrounds",
  "Borders & rings",
  "Effects & motion",
  "Interaction",
  "States",
  "Responsive",
  "Dark mode",
  "Advanced selectors",
  "Other",
] as const;

export type ClassGroup = (typeof CLASS_GROUPS)[number];

/** Split only outside arbitrary values/selectors (which may contain colons). */
export function splitClassVariants(token: string): string[] {
  const parts: string[] = [];
  let start = 0;
  let depth = 0;
  let quote = "";
  for (let i = 0; i < token.length; i++) {
    const char = token[i];
    if (char === "\\") {
      i++;
      continue;
    }
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      continue;
    }
    if (char === "[" || char === "(") depth++;
    if (char === "]" || char === ")") depth--;
    if (char === ":" && depth === 0) {
      parts.push(token.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(token.slice(start));
  return parts;
}

export function classGroup(token: string): ClassGroup {
  const parts = splitClassVariants(token);
  const variants = parts.slice(0, -1);
  const utility = parts[parts.length - 1]
    .replace(/^!|!$/g, "")
    .replace(/^-/, "");
  if (
    variants.some(
      (part) => part.startsWith("[") || part === "*" || part === "**"
    )
  )
    return "Advanced selectors";
  if (variants.includes("dark")) return "Dark mode";
  if (
    variants.some(
      (part) =>
        /^(?:(?:min|max)-)?(?:sm|md|lg|xl|2xl|\[.+\])$/.test(part) ||
        part.startsWith("@")
    )
  )
    return "Responsive";
  if (variants.length) return "States";
  if (
    /^(?:block|inline|inline-block|flex|inline-flex|grid|inline-grid|hidden|contents|flow-root|table|static|fixed|absolute|relative|sticky)$/.test(
      utility
    ) ||
    /^(?:flex|grid|col|row|auto-cols|auto-rows|items|justify|content|self|place|order|grow|shrink|basis|overflow|overscroll|inset|top|right|bottom|left|start|end|z|float|clear|isolate|isolation|object|aspect)-/.test(
      utility
    )
  )
    return "Layout";
  if (/^(?:(?:min|max)-)?(?:w|h|size)-/.test(utility)) return "Sizing";
  if (/^(?:p[xytrbles]?|m[xytrbles]?|gap(?:-[xy])?|space-[xy])-/.test(utility))
    return "Spacing";
  if (
    /^(?:font|leading|tracking|line-clamp|indent|decoration|underline-offset|whitespace|break|hyphens|list)-/.test(
      utility
    ) ||
    /^(?:antialiased|subpixel-antialiased|italic|not-italic|uppercase|lowercase|capitalize|normal-case|truncate|underline|overline|line-through|no-underline|text-(?:xs|sm|base|lg|xl|[2-9]xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty)(?:\/.*)?)$/.test(
      utility
    ) ||
    /^text-\[(?:length:|[0-9])/.test(utility)
  )
    return "Typography";
  if (/^(?:bg|text|fill|stroke|from|via|to)-/.test(utility))
    return "Colors & backgrounds";
  if (/^(?:border|rounded|ring|outline|divide)(?:-|$)/.test(utility))
    return "Borders & rings";
  if (
    /^(?:shadow|inset-shadow|opacity|transition|duration|ease|delay|animate|transform|translate|scale|rotate|skew|origin|blur|filter|backdrop|brightness|contrast|saturate|grayscale|mix-blend|will-change)(?:-|$)/.test(
      utility
    ) ||
    utility.startsWith("[transition:")
  )
    return "Effects & motion";
  if (
    /^(?:cursor|pointer-events|select|resize|touch|appearance|scroll|snap|caret|accent)(?:-|$)/.test(
      utility
    )
  )
    return "Interaction";
  return "Other";
}

export function groupedClasses(value: string) {
  const tokens = value.match(/\S+/g) ?? [];
  return CLASS_GROUPS.map((name) => ({
    name,
    entries: tokens.flatMap((token, index) =>
      classGroup(token) === name ? [{ token, index }] : []
    ),
  })).filter((group) => group.entries.length > 0);
}

/** Replace by original index, never sort or deduplicate the actual class string. */
export function replaceClass(
  value: string,
  index: number,
  replacement: string
) {
  let current = 0;
  return value.replace(/\S+/g, (token) =>
    current++ === index ? replacement.trim() : token
  );
}
