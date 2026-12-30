import "server-only";
import { source } from "./source";
import { defaultPreset } from "@rlzee/ui/styles/presets";
import type { RegistryPreset } from "@rlzee/registry";
import {
  FOUNDATION_TITLE,
  BASE_COMPONENTS_TITLE,
  getPresetFoundationItems,
  getBaseComponentItems,
  type DocsNavItem,
  type DocsNavSection,
} from "./docs";

export function getDocsComponents() {
  const children = source.pageTree.children;
  const section = children.find((item) =>
    item.type === "folder" &&
    String(item.name).toLowerCase() === "components"
  );
  return section?.type === "folder"
    ? section.children.filter((item) => item.type === "page")
    : [];
}

function collectDocsPages(
  node: typeof source.pageTree | (typeof source.pageTree.children)[number],
  pages: Omit<DocsNavItem, "section">[] = []
): Omit<DocsNavItem, "section">[] {
  if ("type" in node && node.type === "page")
    pages.push({ id: node.url, name: String(node.name) });
  if ("children" in node)
    node.children.forEach((child) => collectDocsPages(child, pages));
  return pages;
}

/** MDX bodies must never enter a client bundle just to build navigation. */
export function getDocsExplorerSections(
  preset: RegistryPreset = defaultPreset
): DocsNavSection[] {
  const descriptions = new Map(source.getPages().map((page) => [page.url, page.data.description]));
  const components = collectDocsPages(source.pageTree)
    .filter((page) => page.id.startsWith("/docs/components/"))
    .map((page) => ({
      ...page,
      section: "Components",
      description: descriptions.get(page.id),
    }));
  return [
    { title: FOUNDATION_TITLE, items: getPresetFoundationItems(preset) },
    { title: BASE_COMPONENTS_TITLE, items: getBaseComponentItems() },
    { title: "Components", items: components },
  ];
}
