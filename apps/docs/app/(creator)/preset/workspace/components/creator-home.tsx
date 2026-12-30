"use client";

import Link from "next/link";
import { BorderFlashFrame } from "@/components/border-flash";
import { Badge } from "@rlzee/ui/components/ui/badge";
import { Button } from "@rlzee/ui/components/ui/button";
import { Card } from "@rlzee/ui/components/ui/card";
import { Empty } from "@rlzee/ui/components/ui/empty";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  FilePlus2,
  Layers2,
  Plus,
} from "lucide-react";
import {
  SHOWCASE_PRESETS,
  type findShowcasePreset,
} from "@/lib/showcase-presets";
import type { CreatorDraft } from "@creator/features/draft/lib/creator-draft";

type Starter = NonNullable<ReturnType<typeof findShowcasePreset>>;

export function CreatorHome({
  draft,
  error,
  onResume,
  onStart,
}: {
  draft?: CreatorDraft | "invalid";
  error: string;
  onResume: () => void;
  onStart: (preset?: Starter) => void;
}) {
  return (
    <div className="relative isolate mx-2 flex min-h-svh flex-col bg-secondary text-foreground">
      <header className="sticky top-0 z-40 flex h-(--header-height) shrink-0 items-center justify-between bg-secondary px-4 sm:px-6">
        <Button variant="link" size="sm" render={<Link href="/" />}>
          <ArrowLeft className="size-4" /> rlz-ui
        </Button>
        <span className="flex items-center gap-2 text-sm font-medium">
          <Layers2 className="size-4" /> Presets
        </span>
        <span className="text-xs text-muted-foreground">
          Your local workspace
        </span>
      </header>

      <main className="relative mb-2 flex-1 overflow-clip rounded-md bg-background">
        <BorderFlashFrame className="z-10" />
        <div
          aria-hidden="true"
          className="pointer-events-none sticky top-(--header-height) z-30 h-0"
        >
          <div className="absolute inset-x-0 top-0 h-2 overflow-hidden">
            <div className="absolute left-0 top-0 size-2 bg-secondary" />
            <div className="absolute right-0 top-0 size-2 bg-secondary" />
            <BorderFlashFrame className="h-4" />
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-6 py-12 lg:px-10 lg:py-16">
          <div className="flex items-end justify-between gap-6">
            <div>
              <p className="mb-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Preset creator
              </p>
              <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">
                Make it yours.
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                Pick up where you left off, or give your next idea a starting
                point.
              </p>
            </div>
            <Button onClick={() => onStart()}>
              <Plus className="size-4" /> New preset
            </Button>
          </div>

          <section aria-labelledby="recent-heading" className="mt-12">
            <h2
              id="recent-heading"
              className="flex items-center gap-2 text-sm font-medium"
            >
              <Clock3 className="size-4 text-muted-foreground" /> Recently
              edited
            </h2>
            {draft && draft !== "invalid" ? (
              <Card className="group relative mt-5 max-w-xl transition-colors hover:border-ring/40 hover:bg-accent/80 focus-within:border-ring/40 focus-within:bg-accent/30 dark:hover:ring-ring/40 dark:focus-within:ring-ring/40">
                <Card.Body className="flex items-center gap-5">
                  <Empty.Media variant="secondary" size="lg" aria-hidden="true">
                    <Layers2 />
                  </Empty.Media>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center gap-2">
                      <Card.Title className="truncate text-sm">
                        {draft.preset.name.trim() || "Untitled preset"}
                      </Card.Title>
                      <Badge variant="outline">Draft</Badge>
                    </div>
                    <Card.Description>
                      {draft.updatedAt
                        ? `Edited ${new Date(draft.updatedAt).toLocaleString()}`
                        : "Saved on this device"}
                    </Card.Description>
                    <p className="mt-2 text-xs text-muted-foreground transition-colors group-hover:text-foreground group-focus-within:text-foreground">
                      Resume editing <span aria-hidden="true">→</span>
                    </p>
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-focus-within:-translate-y-0.5 group-focus-within:translate-x-0.5 motion-reduce:transform-none"
                  />
                </Card.Body>
                <Button
                  variant="link"
                  aria-label="Resume draft"
                  onClick={onResume}
                  className="absolute inset-0 h-full w-full cursor-pointer"
                />
              </Card>
            ) : (
              <Empty className="mt-5 border border-dashed">
                <Empty.Header>
                  <Empty.Title>
                    {draft === "invalid"
                      ? "Unable to read your draft"
                      : "A fresh canvas, waiting for you."}
                  </Empty.Title>
                  <Empty.Description>
                    {draft === "invalid"
                      ? "The saved data is invalid or from an unsupported version. Start a new preset to replace it."
                      : "Your most recent draft will appear here. Changes are saved automatically on this device."}
                  </Empty.Description>
                </Empty.Header>
              </Empty>
            )}
          </section>

          <section aria-labelledby="starters-heading" className="mt-12">
            <div className="mb-5">
              <h2 id="starters-heading" className="text-sm font-medium">
                Start with a preset
              </h2>
              <p className="mt-1.5 text-xs text-muted-foreground">
                A starting point, not a limit. Everything is yours to change.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
              <Card className="relative min-h-56 justify-center bg-transparent border-dashed transition-colors hover:border-ring/40 hover:bg-accent/80 focus-within:border-ring/40 focus-within:bg-accent/30 dark:border dark:ring-0">
                <Empty>
                  <Empty.Header>
                    <Empty.Media variant="secondary">
                      <FilePlus2 />
                    </Empty.Media>
                    <Empty.Title>From scratch</Empty.Title>
                    <Empty.Description>
                      Your ideas. A clean slate.
                    </Empty.Description>
                  </Empty.Header>
                </Empty>
                <Button
                  variant="link"
                  aria-label="From scratch"
                  onClick={() => onStart()}
                  className="absolute inset-0 h-full w-full cursor-pointer"
                />
              </Card>
              {SHOWCASE_PRESETS.map((item) => (
                <Card key={item.id} className="group relative gap-0 py-0">
                  <PresetThumbnail preset={item} />
                  <Card.Header className="py-4 border-t border-border/50">
                    <Card.Title className="flex items-center justify-between text-sm">
                      {item.label}
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </Card.Title>
                    <Card.Description>{item.caption}</Card.Description>
                  </Card.Header>
                  <Button
                    variant="link"
                    aria-label={`Start with ${item.label}`}
                    onClick={() => onStart(item)}
                    className="absolute inset-0 h-full w-full"
                  />
                </Card>
              ))}
            </div>
          </section>
          {error && (
            <p role="alert" className="mt-6 text-sm text-destructive">
              {error}
            </p>
          )}
          <p className="mt-10 text-xs text-muted-foreground">
            Stored in this browser. One draft at a time. Nothing is uploaded or
            shared.
          </p>
        </div>
      </main>
    </div>
  );
}

function PresetThumbnail({ preset }: { preset: Starter }) {
  const radius =
    preset.id === "bloom"
      ? 18
      : preset.id === "grey" || preset.id === "terminal"
      ? 2
      : 8;
  return (
    <div
      aria-hidden="true"
      className="flex h-40 items-center justify-center bg-muted/10 p-6"
      style={{
        backgroundColor: `color-mix(in srgb, ${preset.swatch} 7%, var(--background))`,
      }}
    >
      <div
        className="w-full max-w-52 border bg-background p-4 shadow-sm transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transform-none"
        style={{
          borderRadius: radius,
          boxShadow:
            preset.id === "neuro" ? `4px 4px 0 ${preset.swatch}` : undefined,
        }}
      >
        <div className="mb-4 flex items-center gap-2">
          <span
            className="size-6"
            style={{ background: preset.swatch, borderRadius: radius }}
          />
          <div className="space-y-1.5">
            <div className="h-1.5 w-16 rounded-full bg-foreground/50" />
            <div className="h-1 w-10 rounded-full bg-foreground/15" />
          </div>
        </div>
        <div
          className="mb-3 h-6 border bg-muted/10"
          style={{ borderRadius: radius / 2 }}
        />
        <div className="flex gap-2">
          <div
            className="h-6 flex-1"
            style={{ background: preset.swatch, borderRadius: radius / 2 }}
          />
          <div
            className="h-6 w-10 border"
            style={{ borderRadius: radius / 2 }}
          />
        </div>
      </div>
    </div>
  );
}
