import type { PresetComponentCustomization } from "@rlzee/registry";

export type TailwindSources = Record<string, string>;

/** Include every authored variant so switching the selected value needs no rebuild. */
export function playgroundCandidates(
  edits: Record<string, PresetComponentCustomization>
): string[] {
  const candidates = new Set<string>();
  const add = (value?: string) => {
    for (const token of value?.trim().split(/\s+/) ?? []) {
      if (token) candidates.add(token);
    }
  };
  const parts = (value?: Record<string, string | undefined>) =>
    Object.values(value ?? {}).forEach(add);

  for (const edit of Object.values(edits)) {
    parts(edit.baseClasses);
    parts(edit.partClasses);
    for (const options of Object.values(edit.variants ?? {})) {
      for (const option of options) {
        if (typeof option === "string" || !option) continue;
        add(option.classes);
        parts(option.partClasses);
      }
    }
  }

  return [...candidates].sort();
}

export function createPlaygroundCompiler() {
  let previousSources: TailwindSources | undefined;
  const compilers = new Map<
    string,
    {
      compiler: ReturnType<typeof buildCompiler>;
      candidates: Set<string>;
    }
  >();
  return async (
    sources: TailwindSources,
    theme: string,
    candidates: string[]
  ) => {
    if (sources !== previousSources) {
      compilers.clear();
      previousSources = sources;
    }
    let entry = compilers.get(theme);
    // Tailwind retains previously generated candidates. Rebase long sessions
    // rather than keeping every intermediate arbitrary value typed by the user.
    if (!entry || new Set([...entry.candidates, ...candidates]).size > 2048) {
      entry = {
        compiler: buildCompiler(sources, theme),
        candidates: new Set(),
      };
      compilers.set(theme, entry);
      // Compiler.build is incremental; cap retained theme versions during editing.
      if (compilers.size > 2) compilers.delete(compilers.keys().next().value!);
    }
    for (const candidate of candidates) entry.candidates.add(candidate);
    try {
      return (await entry.compiler).build([
        ...candidates,
        ...(sources.__rlzUtilityCandidates?.split("\n") ?? []),
        ...[...theme.matchAll(/@utility\s+([\w-]+)/g)].map(
          (match) => match[1]!
        ),
      ]);
    } catch (error) {
      if (compilers.get(theme) === entry) compilers.delete(theme);
      throw error;
    }
  };
}

async function buildCompiler(sources: TailwindSources, theme: string) {
  const { compile } = await import("tailwindcss");
  return compile(
    // The first @theme controls where Tailwind emits variables. If the reference
    // goes first, the draft's --animate-* declarations are treated as reference-only.
    `@layer utilities { @tailwind utilities; }\n${theme}\n@reference "@rlzee/ui/globals.css";`,
    {
      async loadStylesheet(id) {
        if (!Object.hasOwn(sources, id))
          throw new Error(`Unknown stylesheet: ${id}`);
        return { path: id, content: sources[id]!, base: "/" };
      },
    }
  );
}

export const compilePlaygroundCss = createPlaygroundCompiler();
