import type { PresetComponentCustomization } from "@rlzee/registry";

/**
 * Ordinary preview props are runtime inputs, not source changes. Legacy axis
 * selections are retained only where the transformer needs a removal fallback.
 */
export function sourcePreviewCompileEdits(
  edits: Record<string, PresetComponentCustomization>
): Record<string, PresetComponentCustomization> {
  return Object.fromEntries(Object.entries(edits).flatMap(([slug, edit]) => {
    const { props, ...source } = edit;
    const fallbacks = Object.fromEntries(Object.entries(props ?? {})
      .filter(([axis]) => Object.hasOwn(edit.variants ?? {}, axis)));
    const compiled = {
      ...source,
      ...(Object.keys(fallbacks).length ? { props: fallbacks } : {}),
    };
    return Object.values(compiled).some((value) => value !== undefined)
      ? [[slug, compiled]]
      : [];
  }));
}
