"use client";

import * as React from "react";
import { useAtomValue } from "jotai";
import { useIsMac } from "@/hooks/use-is-mac";
import { Button } from "@rlzee/ui/components/ui/button";
import { Kbd } from "@rlzee/ui/components/ui/kbd";
import { ScrollArea } from "@rlzee/ui/components/ui/scroll-area";
import { Tabs } from "@rlzee/ui/components/ui/tabs";
import { RotateCcw } from "lucide-react";
import { presetBuilderAtom } from "@creator/core/state/preset-builder";
import {
  classEditorRequestAtom,
  type ClassEditorRequest,
} from "@creator/features/class-editor/state/class-editor-state";
import { TailwindCodeEditor } from "./tailwind-code-editor";
import { TailwindClassExplorer } from "./tailwind-class-explorer";
import { GroupedClassEditor } from "./grouped-class-editor";
import {
  DependencyImpactNotice,
  PartDependencyNotice,
} from "@creator/shared/components/component-dependencies";
import {
  StyleGroupNotice,
  usePartGroupStatuses,
} from "@creator/shared/components/style-group-notice";
import { sharedClassAnnotations } from "@creator/features/style-groups/lib/style-group-status";

export function ClassEditorPanel({ onClose }: { onClose: () => void }) {
  const request = useAtomValue(classEditorRequestAtom);
  if (!request) return null;
  return (
    <ClassEditorSession key={request.id} request={request} onClose={onClose} />
  );
}

function ClassEditorSession({
  request,
  onClose,
}: {
  request: ClassEditorRequest;
  onClose: () => void;
}) {
  const preset = useAtomValue(presetBuilderAtom);
  const isMac = useIsMac();
  const [draft, setDraft] = React.useState(request.initial);
  const groupStatuses = usePartGroupStatuses(request.member, draft);
  const classAnnotations = React.useMemo(
    () => sharedClassAnnotations(groupStatuses),
    [groupStatuses]
  );
  const [mode, setMode] = React.useState("grouped");
  const [insertRequest, setInsertRequest] = React.useState<{
    id: number;
    text: string;
  } | null>(null);
  const insertCounter = React.useRef(0);
  const colorTokens = React.useMemo(
    () => [
      ...new Set(
        preset.colors.flatMap((group) =>
          group.tokens.map((token) => token.cssVar.replace(/^--/, ""))
        )
      ),
    ],
    [preset.colors]
  );
  const apply = () => {
    request.onApply(draft.trim());
    onClose();
  };
  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          apply();
        }
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">
            Classes for {request.label}
          </h2>
          <p className="text-xs text-muted-foreground">
            {request.status} · Edit Tailwind classes
          </p>
        </div>
        {request.builtIn && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDraft(request.builtIn)}
          >
            <RotateCcw /> Restore built-in
          </Button>
        )}
      </div>
      <ScrollArea className="min-h-0 flex-1 **:data-[slot=scroll-area-scrollbar]:hidden">
        <div className="grid min-w-0 items-start gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
          <div className="flex min-w-0 flex-col gap-4 rounded-xl border border-border/60 bg-accent/20 p-4">
            <div>
              <h3 className="text-sm font-semibold">Applied classes</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Edit or remove classes. Changes are saved when you apply.
              </p>
            </div>
            <StyleGroupNotice member={request.member} classes={draft} editing />
            <DependencyImpactNotice
              component={request.component ?? request.member?.component}
            />
            <PartDependencyNotice member={request.member} />
            <Tabs
              value={mode}
              onValueChange={(value) => {
                setInsertRequest(null);
                setMode(String(value));
              }}
            >
              <Tabs.List aria-label="Class editor view" className="w-fit">
                <Tabs.Indicator />
                <Tabs.Tab value="grouped" className="text-xs">
                  Grouped
                </Tabs.Tab>
                <Tabs.Tab value="raw" className="text-xs">
                  Raw
                </Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="grouped">
                <GroupedClassEditor
                  value={draft}
                  onChange={setDraft}
                  annotations={classAnnotations}
                />
              </Tabs.Panel>
              <Tabs.Panel value="raw">
                <TailwindCodeEditor
                  value={draft}
                  onChange={setDraft}
                  onApply={apply}
                  colorTokens={colorTokens}
                  utilities={preset.base.utilities}
                  insertRequest={insertRequest}
                />
              </Tabs.Panel>
            </Tabs>
          </div>
          <TailwindClassExplorer
            value={draft}
            colorTokens={colorTokens}
            utilities={preset.base.utilities}
            insertionMode={mode === "grouped" ? "append" : "cursor"}
            onInsert={(text) => {
              if (mode === "grouped") {
                setDraft(
                  (current) =>
                    `${current}${
                      current && !/\s$/.test(current) ? " " : ""
                    }${text}`
                );
              } else {
                setInsertRequest({ id: ++insertCounter.current, text });
              }
            }}
          />
        </div>
      </ScrollArea>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-background px-4 py-3">
        <div className="hidden flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground sm:flex">
          {mode === "raw" && (
            <span className="inline-flex items-center gap-1">
              <Kbd>{isMac ? "Cmd" : "Ctrl"}</Kbd>
              <span>+</span>
              <Kbd>Space</Kbd>
              <span>Suggestions</span>
            </span>
          )}
          {mode === "raw" && <span aria-hidden="true">·</span>}
          <span className="inline-flex items-center gap-1">
            <Kbd>{isMac ? "Cmd" : "Ctrl"}</Kbd>
            <span>+</span>
            <Kbd>Enter</Kbd>
            <span>Apply</span>
          </span>
        </div>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={apply}>
            Apply classes
          </Button>
        </div>
      </div>
    </div>
  );
}
