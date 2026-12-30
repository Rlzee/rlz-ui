"use client";

import * as React from "react";
import { atom, useAtomValue, useSetAtom } from "jotai";

import {
  FOUNDATION_TITLE,
  type DocsNavItem,
  type DocsNavSection,
} from "@/lib/docs";
import { useSelectedComponent } from "@/hooks/use-selected-component";
import { classEditorRequestAtom } from "@creator/features/class-editor/state/class-editor-state";

import { Sidebar } from "@rlzee/ui/components/ui/sidebar";
import { BorderFlash } from "@/components/border-flash";
import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { Input } from "@rlzee/ui/components/ui/input";
import { Button } from "@rlzee/ui/components/ui/button";
import { Command, CommandDialog } from "@rlzee/ui/components/ui/command";
import { Kbd } from "@rlzee/ui/components/ui/kbd";
import {
  componentEditsAtom,
  presetBuilderAtom,
} from "@creator/core/state/preset-builder";
import {
  editedComponentSlugs,
  isExplorerItemVisible,
} from "@creator/workspace/lib/creator-explorer";

import { Plus, Search } from "lucide-react";

type ExplorerProps = React.ComponentProps<typeof Sidebar> & {
  sections: DocsNavSection[];
};
type CatalogueItem = { value: string; label: string; item: DocsNavItem };
type CatalogueGroup = { value: string; items: CatalogueItem[] };

// Entry selected when the creator opens with nothing chosen yet.
const DEFAULT_SELECTED_ID = "info";
const presetIdAtom = atom((get) => get(presetBuilderAtom).id);
// Property edits should not rerender the catalogue unless its membership changes.
const editedSlugsAtom = atom((get) =>
  JSON.stringify(editedComponentSlugs(get(componentEditsAtom)).sort())
);

export function Explorer({ sections, ...props }: ExplorerProps) {
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = useSelectedComponent();
  const setClassEditorRequest = useSetAtom(classEditorRequestAtom);
  const presetId = useAtomValue(presetIdAtom);
  const editedSlugs = useAtomValue(editedSlugsAtom);
  const edited = React.useMemo(
    () => new Set<string>(JSON.parse(editedSlugs)),
    [editedSlugs]
  );
  const [added, setAdded] = React.useState<{
    presetId: string;
    ids: Set<string>;
  }>({ presetId, ids: new Set() });
  const addedIds = React.useMemo(
    () => (added.presetId === presetId ? added.ids : new Set<string>()),
    [added, presetId]
  );
  const [catalogueOpen, setCatalogueOpen] = React.useState(false);
  const select = (item: DocsNavItem) => {
    if (selected?.id !== item.id) setClassEditorRequest(null);
    setSelected(item);
  };
  const add = (item: DocsNavItem) => {
    setAdded({ presetId, ids: new Set([...addedIds, item.id]) });
    setQuery("");
    select(item);
    setCatalogueOpen(false);
  };
  const catalogueSections = React.useMemo(
    () =>
      sections
        .filter((section) => section.title !== FOUNDATION_TITLE)
        .map((section) => ({
          value: section.title,
          items: section.items
            .filter(
              (item) =>
                !isExplorerItemVisible(item, edited, addedIds, selected?.id)
            )
            .map((item) => ({ value: item.id, label: item.name, item })),
        }))
        .filter((section) => section.items.length > 0),
    [sections, edited, addedIds, selected?.id]
  );
  const hasComponents = sections.some(
    (section) =>
      section.title !== FOUNDATION_TITLE &&
      section.items.some((item) =>
        isExplorerItemVisible(item, edited, addedIds, selected?.id)
      )
  );

  React.useEffect(() => {
    if (selected) return;

    const fallback = sections
      .flatMap((section) => section.items)
      .find((item) => item.id === DEFAULT_SELECTED_ID);

    if (fallback) {
      setSelected(fallback);
    }
  }, [sections, selected, setSelected]);

  const visibleSections = React.useMemo(() => {
    const q = query.trim().toLowerCase();

    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            isExplorerItemVisible(item, edited, addedIds, selected?.id) &&
            item.name.toLowerCase().includes(q)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [sections, query, edited, addedIds, selected?.id]);

  return (
    <CommandDialog open={catalogueOpen} onOpenChange={setCatalogueOpen}>
      <Sidebar
        data-creator-tour="explorer"
        variant="sidebar"
        className="top-[calc(var(--header-height)+1px)]! bottom-[calc(0.5rem+1px)]! ml-[calc(0.5rem+1px)] h-auto! p-0! border-r-transparent! **:data-[slot=sidebar-inner]:relative **:data-[slot=sidebar-inner]:rounded-l-md **:data-[slot=sidebar-inner]:bg-background!"
        {...props}
      >
        <BorderFlash
          border="right"
          animation="bottom"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden md:block"
        />
        <Sidebar.Header>
          <InputGroup>
            <InputGroup.Addon align="inline-start">
              <Search />
            </InputGroup.Addon>
            <Input
              aria-label="Find in explorer"
              type="search"
              placeholder="Find"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </InputGroup>
          <CommandDialog.Trigger
            render={<Button variant="outline" size="sm" />}
          >
            <Plus /> Add component
          </CommandDialog.Trigger>
        </Sidebar.Header>
        <Sidebar.Body>
          {visibleSections.map((section) => (
            <Sidebar.Group key={section.title}>
              <Sidebar.GroupLabel>{section.title}</Sidebar.GroupLabel>
              <Sidebar.List>
                {section.items.map((item) => (
                  <Sidebar.ButtonField key={item.id}>
                    <Sidebar.Button
                      size="sm"
                      isActive={selected?.id === item.id}
                      onClick={() => select(item)}
                    >
                      {item.name}
                    </Sidebar.Button>
                  </Sidebar.ButtonField>
                ))}
              </Sidebar.List>
            </Sidebar.Group>
          ))}
          {visibleSections.length === 0 && (
            <Sidebar.Group>
              <Sidebar.List className="text-muted-foreground">
                No results for "{query}".
              </Sidebar.List>
            </Sidebar.Group>
          )}
          {!hasComponents && !query && (
            <Sidebar.Group>
              <Sidebar.GroupLabel>Components</Sidebar.GroupLabel>
              <p className="px-2 text-xs text-muted-foreground">
                No components yet. Add one to start customizing.
              </p>
            </Sidebar.Group>
          )}
        </Sidebar.Body>
      </Sidebar>
      <CommandDialog.Content>
        <CommandDialog.Title>Add a component</CommandDialog.Title>
        <CommandDialog.Description>
          Choose a component to customize. Its default styles stay unchanged
          until you edit them.
        </CommandDialog.Description>
        <Command items={catalogueSections} defaultValue={query}>
          <InputGroup variant="secondary">
            <InputGroup.Addon align="inline-start">
              <Search />
            </InputGroup.Addon>
            <Command.Input
              autoFocus
              aria-label="Search components"
              placeholder="Search components…"
            />
          </InputGroup>
          <Command.Empty>
            No components found. Try another search.
          </Command.Empty>
          <Command.List>
            {(group: CatalogueGroup) => (
              <Command.Group key={group.value} items={group.items}>
                <Command.GroupLabel>{group.value}</Command.GroupLabel>
                <Command.Collection>
                  {(entry: CatalogueItem) => (
                    <Command.Item
                      key={entry.value}
                      value={entry}
                      aria-label={`Add ${entry.label}`}
                      onClick={() => add(entry.item)}
                    >
                      <span className="flex-1">{entry.label}</span>
                      <Plus className="size-4 text-muted-foreground" />
                    </Command.Item>
                  )}
                </Command.Collection>
              </Command.Group>
            )}
          </Command.List>
          <Command.Footer>
            <span>Choose a component to customize</span>
            <span className="flex items-center gap-2">
              <Kbd>↵</Kbd> Add
            </span>
          </Command.Footer>
        </Command>
      </CommandDialog.Content>
    </CommandDialog>
  );
}
