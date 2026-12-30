"use client";

import { useMemo, useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { RotateCcw } from "lucide-react";
import { ICON_CATALOG_NAMES, type ComponentIcon } from "@rlzee/registry";
import { Badge } from "@rlzee/ui/components/ui/badge";
import { Button } from "@rlzee/ui/components/ui/button";
import { Input } from "@rlzee/ui/components/ui/input";
import { Listbox } from "@rlzee/ui/components/ui/listbox";
import {
  presetBuilderAtom,
  setIconOverrideAtom,
} from "@creator/core/state/preset-builder";
import {
  iconLibraryOf,
  iconOverridesForComponent,
  resolveComponentIcon,
} from "@creator/core/lib/icon-settings";
import { IconGlyph } from "@creator/shared/components/icon-glyph";

/** Generic per-icon editor derived from the component's registry metadata. */
export function IconProperties({
  slug,
  icons,
}: {
  slug: string;
  icons: readonly ComponentIcon[];
}) {
  const preset = useAtomValue(presetBuilderAtom);
  const setIconOverride = useSetAtom(setIconOverrideAtom);
  const library = iconLibraryOf(preset);
  const overrides = iconOverridesForComponent(preset, slug);
  const [openIcon, setOpenIcon] = useState("");
  const [query, setQuery] = useState("");
  const names = ICON_CATALOG_NAMES[library];
  const trimmed = query.trim().toLowerCase();
  const matches = useMemo(() => {
    const matching = trimmed
      ? names.filter((name) => name.toLowerCase().includes(trimmed))
      : names;
    return { count: matching.length, items: matching.slice(0, 80) };
  }, [names, trimmed]);

  if (icons.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 px-2 py-2">
      {icons.map((icon) => {
        const override = overrides?.[icon.name];
        const resolved = resolveComponentIcon(preset, slug, icon);
        const defaultExport = icon.libraries[library];
        const overridden = override !== undefined;
        const open = openIcon === icon.name;

        const choose = (exportName: string) => {
          setIconOverride(slug, icon.name, {
            ...(override ?? {}),
            [library]: exportName,
          });
          setOpenIcon("");
          setQuery("");
        };
        const reset = () => {
          setIconOverride(slug, icon.name, undefined);
          if (open) {
            setOpenIcon("");
            setQuery("");
          }
        };

        return (
          <div
            key={icon.name}
            data-icon-property={icon.name}
            className="flex flex-col gap-1.5 rounded-md border border-border/60 p-2"
          >
            <div className="flex items-center gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/30">
                <IconGlyph library={library} exportName={resolved.exportName} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-medium capitalize">
                    {icon.name.replaceAll("-", " ")}
                  </span>
                  {overridden && (
                    <Badge
                      variant="secondary"
                      className="px-1.5 py-0 text-[10px]"
                    >
                      Custom
                    </Badge>
                  )}
                </div>
                <p className="truncate font-mono text-[10px] text-muted-foreground">
                  {resolved.exportName ?? `No ${library} export`}
                </p>
              </div>
              <Button
                variant="ghost"
                size="xs"
                aria-expanded={open}
                onClick={() => {
                  setOpenIcon(open ? "" : icon.name);
                  setQuery("");
                }}
              >
                {open ? "Close" : "Change"}
              </Button>
              {overridden && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Reset ${icon.name} icon`}
                  title="Use the library default"
                  onClick={reset}
                >
                  <RotateCcw />
                </Button>
              )}
            </div>
            {resolved.warning && (
              <p
                role="status"
                className="text-[10px] leading-snug text-muted-foreground"
              >
                {resolved.warning}
              </p>
            )}
            {open && (
              <div className="flex flex-col gap-1.5 rounded-md bg-muted/20 p-2">
                <Input
                  autoFocus
                  variant="secondary"
                  className="h-8 text-xs"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${library} icons`}
                  aria-label={`Search ${library} icons for ${icon.name}`}
                />
                <Listbox
                  value={resolved.exportName ?? null}
                  onValueChange={(value) => {
                    if (
                      typeof value === "string" &&
                      value !== resolved.exportName
                    )
                      choose(value);
                  }}
                >
                  <Listbox.List
                    scrollFade={false}
                    aria-label={`${library} icons for ${icon.name}`}
                    className="max-h-48 rounded-md border bg-popover p-1"
                  >
                    {matches.items.map((name) => (
                      <Listbox.Item
                        key={name}
                        value={name}
                        className="gap-1.5 py-1 pr-2 pl-1.5 text-[11px]"
                      >
                        <Listbox.ItemIndicator />
                        <IconGlyph
                          library={library}
                          exportName={name}
                          className="size-3.5"
                        />
                        <span className="truncate font-mono">{name}</span>
                      </Listbox.Item>
                    ))}
                  </Listbox.List>
                </Listbox>
                {matches.items.length === 0 && (
                  <p className="px-1.5 py-2 text-xs text-muted-foreground">
                    No icons found.
                  </p>
                )}
                <p className="text-[10px] text-muted-foreground">
                  {matches.count} of {names.length} {library} exports
                  {defaultExport
                    ? ` · default ${defaultExport}`
                    : " · no library default"}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
