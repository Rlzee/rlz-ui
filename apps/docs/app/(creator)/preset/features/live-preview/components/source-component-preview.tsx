"use client";

import * as React from "react";
import { CircleAlert, LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { Select } from "@rlzee/ui/components/ui/select";
import { capabilitiesOf } from "@rlzee/ui/registry/resolve-capabilities";
import type { IconConfig } from "@rlzee/registry";
import { previewSelection } from "@creator/features/live-preview/lib/source-preview/selection";
import { sourcePreviewCompileEdits } from "@creator/features/live-preview/lib/source-preview/compile-edits";
import type { PlaygroundState } from "@creator/features/live-preview/lib/playground-state";
import { SourcePreviewRuntime } from "@creator/features/live-preview/lib/source-preview/runtime";
import { sourcePreviewExternals } from "@creator/features/live-preview/lib/source-preview/load-externals";
import type { SourcePreviewBundle } from "@creator/features/live-preview/lib/source-preview/types";
import { WorkspacePanelHeader } from "@creator/workspace/components/workspace-panel";

type RenderedExample = {
  id: string;
  label: string;
  Component?: React.ComponentType;
  warning?: string;
  primary?: boolean;
  group?: string;
  groupLabel?: string;
};

export function SourceComponentPreview({
  slug,
  edits,
  icons,
  onApplied,
}: Pick<PlaygroundState, "edits"> & {
  slug: string;
  icons?: IconConfig;
  onApplied: (edits: PlaygroundState["edits"]) => void;
}) {
  const [runtime, setRuntime] = React.useState(
    () => new SourcePreviewRuntime()
  );
  const [epoch, setEpoch] = React.useState(0);
  const [view, setView] = React.useState<{
    scenarios: RenderedExample[];
    warnings: string[];
  }>();
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(true);
  const [chosenScenario, setChosenScenario] = React.useState("");
  const serialized = React.useMemo(
    () => JSON.stringify(sourcePreviewCompileEdits(edits)), [edits]
  );
  const serializedIcons = JSON.stringify(icons ?? null);
  const selectedProps = JSON.stringify(previewSelection(slug, edits[slug]));
  const selection = React.useRef(previewSelection(slug, edits[slug]));
  const installedDefaults = JSON.stringify(edits[slug]?.defaultVariants ?? {});
  const removedAxes = JSON.stringify(Object.entries(edits[slug]?.variants ?? {})
    .filter(([, values]) => values.length === 0).map(([axis]) => axis));

  // A new installed default may change a compound component's context default.
  // Recreate that runtime deliberately; ordinary style edits keep their identity.
  React.useEffect(() => {
    setRuntime(new SourcePreviewRuntime());
  }, [slug, installedDefaults, removedAxes]);

  React.useEffect(() => {
    selection.current = JSON.parse(selectedProps);
    runtime.setSelection(selection.current);
    // Refresh the existing wrappers without requesting or evaluating new source.
    setView((current) => current ? { ...current } : current);
  }, [runtime, selectedProps]);

  React.useEffect(() => {
    const controller = new AbortController();
    setPending(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/preset/preview/source/compile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug,
            edits: JSON.parse(serialized),
            ...(icons ? { icons: JSON.parse(serializedIcons) } : {}),
          }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(await response.text());
        const bundle: SourcePreviewBundle = await response.json();
        if (controller.signal.aborted) return;
        const externals = await sourcePreviewExternals(bundle);
        if (controller.signal.aborted) return;
        const next = runtime.load(bundle, externals);
        const snapshot = JSON.parse(serialized) as PlaygroundState["edits"];
        runtime.setSelection(selection.current);
        setView({
          scenarios: next.scenarios,
          warnings: bundle.warnings,
        });
        setChosenScenario((chosen) =>
          next.scenarios.some(({ id, group }) => id === chosen || group === chosen) ? chosen : ""
        );
        onApplied(snapshot);
        setError("");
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
  }, [slug, serialized, serializedIcons, runtime, onApplied]);

  const reset = () => {
    setRuntime(new SourcePreviewRuntime());
    setView(undefined);
    setError("");
    setEpoch((value) => value + 1);
  };
  const axes = new Set(
    capabilitiesOf(slug)?.variants?.map((axis) => axis.name)
  );
  const editable = new Set(capabilitiesOf(slug)?.editableProperties);
  const scenarioOnly = Object.keys(edits[slug]?.props ?? {}).filter(
    (key) => !axes.has(key) && editable.has(key)
  );
  const unsupported = Object.keys(edits[slug]?.props ?? {}).filter(
    (key) => !axes.has(key) && !editable.has(key)
  );
  const groups = new Map<string, {
    id: string;
    label: string;
    grouped: boolean;
    scenarios: RenderedExample[];
  }>();
  for (const scenario of view?.scenarios ?? []) {
    const id = scenario.group ?? scenario.id;
    if (!groups.has(id)) groups.set(id, {
      id,
      label: scenario.groupLabel ?? scenario.label,
      grouped: !!scenario.group,
      scenarios: [],
    });
    groups.get(id)!.scenarios.push(scenario);
  }
  const scenarioGroups = [...groups.values()];

  return (
    <div data-source-preview={slug} className="flex min-h-full flex-col">
      <WorkspacePanelHeader className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="truncate text-sm font-medium capitalize">
            {slug.replaceAll("-", " ")}
          </h2>
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          {pending ? (
            <span
              role="status"
              data-preview-status="pending"
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <LoaderCircle
                className="size-3 animate-spin"
                aria-hidden="true"
              />
              Updating
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className={`size-1.5 rounded-full ${
                  error ? "bg-destructive" : "bg-emerald-500"
                }`}
                aria-hidden="true"
              />
              {error ? "Update failed" : "Live preview"}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {view && (
            <Select
              value={chosenScenario}
              onValueChange={(value) => {
                if (typeof value === "string") setChosenScenario(value);
              }}
            >
              <Select.Trigger
                size="sm"
                className="w-44 text-xs"
                aria-label="Preview scenario"
              >
                <Select.Value>
                  {scenarioGroups.find(({ id }) => id === chosenScenario)
                    ?.label ?? "All"}
                </Select.Value>
                <Select.Icon />
              </Select.Trigger>
              <Select.Content>
                <Select.List>
                  {[{ id: "", label: "All" }, ...scenarioGroups].map(
                    ({ id, label }) => (
                      <Select.Item key={id} value={id}>
                        <Select.ItemIndicator />
                        <Select.ItemText>{label}</Select.ItemText>
                      </Select.Item>
                    )
                  )}
                </Select.List>
              </Select.Content>
            </Select>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={reset}
            aria-label="Reset source preview"
            title="Reset preview"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </WorkspacePanelHeader>
      {(error ||
        scenarioOnly.length > 0 ||
        unsupported.length > 0 ||
        !!view?.warnings.length) && (
        <div className="space-y-2 border-b bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
          {error && (
            <p
              role="alert"
              data-preview-status="error"
              className="flex items-start gap-2 text-destructive"
            >
              <CircleAlert
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>
                {error} {view && "Keeping the last valid components."}
              </span>
            </p>
          )}
          {scenarioOnly.length > 0 && (
            <p role="status">
              Preview-only props, not installed defaults:{" "}
              {scenarioOnly.join(", ")}.
            </p>
          )}
          {unsupported.length > 0 && (
            <p role="status">
              Props not applied by this preview: {unsupported.join(", ")}.
            </p>
          )}
          {view?.warnings.map((warning, index) => (
            <p role="status" key={index}>
              {warning}
            </p>
          ))}
        </div>
      )}
      {view && (
        <SourcePreviewBoundary key={epoch} reset={reset}>
          <section aria-label="Preset preview" className="flex-1 px-5 sm:px-8">
            <div className="mx-auto flex w-full max-w-5xl flex-col divide-y divide-border/50">
              {(chosenScenario
                ? scenarioGroups.filter(({ id }) => id === chosenScenario)
                : scenarioGroups
              ).map(({ id, label, grouped, scenarios }) => (
                <div
                  key={id}
                  data-preview-group={id}
                  className="min-w-0 py-5"
                >
                  <h3 className="text-xs font-medium text-muted-foreground">
                    {label}
                  </h3>
                  <div className={grouped ? "flex flex-wrap items-start justify-center gap-x-8 gap-y-6 py-8" : ""}>
                    {scenarios.map(({ id, label, Component, warning }) => (
                      <div
                        key={id}
                        data-preview-scenario={id}
                        className={grouped
                          ? "flex min-w-0 max-w-full flex-col items-center gap-3"
                          : "flex min-h-44 items-center justify-center py-8"}
                      >
                        {grouped && (
                          <h4 className="text-xs text-muted-foreground">
                            {label.slice(label.indexOf(":") + 1).trim()}
                          </h4>
                        )}
                        <div className={grouped ? "flex max-w-full flex-col items-center gap-4" : "flex w-full max-w-xl flex-col items-center gap-4"}>
                          {warning ? (
                            <p
                              role="status"
                              className="rounded-md border border-dashed bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground"
                            >
                              {warning}
                            </p>
                          ) : (
                            Component && <Component />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </SourcePreviewBoundary>
      )}
    </div>
  );
}

class SourcePreviewBoundary extends React.Component<
  React.PropsWithChildren<{ reset: () => void }>,
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    if (this.state.error)
      return (
        <div role="alert" data-preview-status="error" className="p-4 text-sm">
          The preview components could not render.{" "}
          <button className="underline" onClick={this.props.reset}>
            Reset source preview
          </button>
        </div>
      );
    return this.props.children;
  }
}
