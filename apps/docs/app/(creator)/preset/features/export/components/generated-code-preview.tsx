"use client";

import * as React from "react";
import { useAtomValue } from "jotai";
import { Download, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { selectedComponentAtom } from "@/hooks/use-selected-component";
import { selectedComponentEditAtom } from "@creator/core/state/editor-selectors";
import { presetBuilderAtom } from "@creator/core/state/preset-builder";
import { iconConfigFromPreset } from "@creator/core/lib/icon-settings";
import { slugFromId } from "@creator/shared/lib/slug";
import { isSourcePreviewComponent } from "@creator/features/live-preview/lib/source-preview/catalog";
import type { GeneratedComponentSource } from "@creator/features/export/lib/generated-source.server";
import { WorkspacePanelHeader } from "@creator/workspace/components/workspace-panel";
import { CodeViewer } from "@creator/shared/components/code-viewer";
import { EmptyState } from "@creator/features/live-preview/components/preview-shell";

export function GeneratedCodePreview({ active }: { active: boolean }) {
  const selected = useAtomValue(selectedComponentAtom);
  const edit = useAtomValue(selectedComponentEditAtom);
  const preset = useAtomValue(presetBuilderAtom);
  const slug = selected ? slugFromId(selected.id) : "";
  const supported = isSourcePreviewComponent(slug);
  const serialized = JSON.stringify(edit ?? {});
  const serializedIcons = JSON.stringify(iconConfigFromPreset(preset));
  const signature = `${serialized}|${serializedIcons}`;
  const [view, setView] = React.useState<{
    data: GeneratedComponentSource;
    signature: string;
    revision: number;
  }>();
  const revision = React.useRef(0);
  const [pending, setPending] = React.useState(true);
  const [error, setError] = React.useState("");
  const [retry, setRetry] = React.useState(0);

  React.useEffect(() => {
    if (!active || !supported) return;
    const controller = new AbortController();
    setPending(true);
    setError("");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/preset/preview/source/code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug,
            edits: { [slug]: JSON.parse(serialized) },
            icons: JSON.parse(serializedIcons),
          }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(await response.text());
        const data: GeneratedComponentSource = await response.json();
        if (controller.signal.aborted) return;
        setView({ data, signature, revision: ++revision.current });
      } catch (error) {
        if (!controller.signal.aborted)
          setError(error instanceof Error ? error.message : String(error));
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [active, supported, slug, serialized, serializedIcons, signature, retry]);

  if (!supported)
    return <EmptyState>Select a component in the explorer to inspect its generated source.</EmptyState>;

  // Never label or copy another component's code, or a stale edit snapshot.
  const current =
    view?.data.slug === slug && view.signature === signature
      ? view
      : undefined;
  function download() {
    if (!current || pending) return;
    const url = URL.createObjectURL(new Blob([current.data.code], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = current.data.fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <section aria-label="Generated component code" className="flex min-w-0 flex-1 flex-col">
      <WorkspacePanelHeader className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate font-mono text-sm font-medium">{current?.data.path ?? `${slug}.tsx`}</h2>
          <p role="status" data-generated-status={pending ? "pending" : error ? "error" : "ready"} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {pending && <LoaderCircle className="size-3 animate-spin" />}
            {pending ? "Generating code…" : error ? "Generation failed" : "Generated source · Read-only"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={download} disabled={!current || pending}>
            <Download /> Download TSX
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Regenerate component code" onClick={() => setRetry((value) => value + 1)} disabled={pending}>
            <RefreshCw />
          </Button>
        </div>
      </WorkspacePanelHeader>
      <div className="space-y-2 border-b px-5 py-3 text-xs leading-relaxed text-muted-foreground">
        <p>Source transformed with the same preset engine as the CLI. This is the component code, not an example or the instrumented canvas.</p>
        <p>Registry imports are shown here. Import aliases, framework directives and icon imports depend on your project configuration. Dependencies are not rewritten in this view.</p>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {!pending && current?.data.warnings.map((warning, index) => (
          <p role="status" key={index} className="text-destructive">{warning}</p>
        ))}
      </div>
      {!pending && current && (
        <div className="relative min-w-0 px-3 py-4" data-generated-component={slug}>
          <CodeViewer key={current.revision} code={current.data.code} lang="tsx" />
        </div>
      )}
    </section>
  );
}
