import { iconCatalogImportKey, type IconLib } from "@rlzee/registry";

const loadedIcons = new Map<string, Promise<unknown>>();

/**
 * Loads exactly one icon component from a supported library. The generated
 * catalog gives the dynamic-import key, so previews and the Creator do not pull
 * the full icon package into the initial bundle.
 */
export function loadIconComponent(
  library: IconLib,
  exportName: string
): Promise<unknown> {
  const key = `${library}:${exportName}`;
  let load = loadedIcons.get(key);
  if (!load) {
    load = (async () => {
      const dynamicKey = iconCatalogImportKey(library, exportName);
      if (library === "lucide" && dynamicKey) {
        const { default: dynamicImports } = await import(
          "lucide-react/dynamicIconImports.mjs"
        );
        const icon = dynamicImports[dynamicKey];
        if (!icon) throw new Error(`Unavailable Lucide icon "${exportName}".`);
        return (await icon()).default;
      }
      if (library === "tabler" && dynamicKey) {
        const { default: dynamicImports } = await import(
          "@tabler/icons-react/dynamic-imports"
        );
        const icon = dynamicImports[dynamicKey];
        if (!icon) throw new Error(`Unavailable Tabler icon "${exportName}".`);
        return (await icon()).default;
      }
      // Aliases outside the canonical catalog still resolve from the package.
      const all =
        library === "lucide"
          ? await import("lucide-react")
          : await import("@tabler/icons-react");
      const component = (all as Record<string, unknown>)[exportName];
      if (!component)
        throw new Error(`Unavailable ${library} icon "${exportName}".`);
      return component;
    })();
    loadedIcons.set(key, load);
    const current = load;
    void load.catch(() => {
      if (loadedIcons.get(key) === current) loadedIcons.delete(key);
    });
  }
  return load;
}
