"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Palette, Plus, Sparkles } from "lucide-react";
import { Button } from "@rlz/ui/components/ui/button";
import { Card } from "@rlz/ui/components/ui/card";
import { Checkbox } from "@rlz/ui/components/ui/checkbox";
import { Input } from "@rlz/ui/components/ui/input";
import { Switch } from "@rlz/ui/components/ui/switch";
import { Tabs } from "@rlz/ui/components/ui/tabs";
import { Progress } from "@rlz/ui/components/ui/progress";
import {
  BorderFlash,
  BorderFlashBox,
} from "@rlz/ui/components/animations/border-flash";
import { presetVariables } from "@/lib/preset-variables";
import { SHOWCASE_PRESETS, showcaseCreatorHref } from "@/lib/showcase-presets";
import { showcasePartClass } from "@/lib/showcase-component-styles";
import { cn } from "@rlz/ui/lib/cn";
import styles from "./preset-showcase.module.css";

const initialTasks = [
  { label: "Define the foundations", complete: true },
  { label: "Make the components yours", complete: false },
  { label: "Ship something great", complete: false },
];

function GridIntersection({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      data-showcase-intersection=""
      className={`pointer-events-none absolute z-50 size-2 -translate-x-1/2 -translate-y-1/2 ${className}`}
    >
      <BorderFlashBox className="size-2 rounded-none bg-background p-0" />
    </span>
  );
}

export function PresetShowcase() {
  const [selectedId, setSelectedId] = useState<string>("default");
  const [tasks, setTasks] = useState(initialTasks);
  const [project, setProject] = useState("Brand refresh");
  const [createdProject, setCreatedProject] = useState("");
  const [notifications, setNotifications] = useState(true);
  const selected = SHOWCASE_PRESETS.find((item) => item.id === selectedId)!;
  const declarations = (dark: boolean) =>
    Object.entries(presetVariables(selected.preset, dark))
      .map(([name, value]) => `--${name}:${value}`)
      .join(";");
  const themeSelector = `[data-showcase-theme="${selected.id}"]`;
  const completed = tasks.filter((task) => task.complete).length;
  const part = (component: string, name = "Root") =>
    showcasePartClass(selected.preset, component, name);

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (project.trim()) setCreatedProject(project.trim());
  }

  return (
    <section
      id="live-configurator"
      aria-labelledby="preset-showcase-heading"
      className="relative"
    >
      <style>{selected.id === "default" ? "" : `${themeSelector}{${declarations(
        false
      )}}.dark ${themeSelector}{${declarations(true)}}`}</style>
      <Tabs
        value={selectedId}
        onValueChange={(value) => {
          if (
            typeof value === "string" &&
            SHOWCASE_PRESETS.some((item) => item.id === value)
          )
            setSelectedId(value);
        }}
        className="gap-0"
      >
        <div className="relative">
          <BorderFlash
            border="bottom"
            animation="right"
            dashed
            className="pointer-events-none absolute inset-0"
          />
          <div className="container flex flex-wrap items-center justify-between gap-x-6">
            <span className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
              <Palette className="size-3.5" aria-hidden="true" /> One interface.
              Different design systems.
            </span>
            <Tabs.List
              aria-label="Demo preset"
              activateOnFocus
              className="min-w-0 max-w-full gap-0 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SHOWCASE_PRESETS.map((item) => (
                <Tabs.Tab key={item.id} value={item.id} className="gap-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: item.swatch }}
                    aria-hidden="true"
                  />
                  {item.label}
                </Tabs.Tab>
              ))}
              <Tabs.Indicator
                variant="underline"
                className="motion-reduce:transition-none"
              />
            </Tabs.List>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[1440px]">
          <Tabs.Panel
            value={selectedId}
            keepMounted
            className="relative grid min-w-0 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]"
          >
            <BorderFlash
              border="left"
              animation="top"
              dashed
              className="pointer-events-none absolute inset-0 z-10"
            />
            <BorderFlash
              border="right"
              animation="bottom"
              dashed
              className="pointer-events-none absolute inset-0 z-10"
            />
            <GridIntersection className="left-0 top-0" />
            <GridIntersection className="left-full top-0" />
            <GridIntersection className="left-0 top-full" />
            <GridIntersection className="left-full top-full" />
            <aside
              aria-label="Selected preset details"
              className="flex flex-col p-6 md:p-8"
            >
              <p className="mb-4 text-xs text-muted-foreground">
                MADE WITH THE CREATOR
              </p>
              <h2
                id="preset-showcase-heading"
                className="max-w-64 text-2xl font-medium leading-tight tracking-tight md:text-3xl"
              >
                Same components.
                <br />
                Entirely yours.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                Change the feel, not the foundation. Explore a preset, then make
                it your own in the Creator.
              </p>
              <p className="mt-8 text-sm font-medium">{selected.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {selected.caption}
              </p>
              {"reference" in selected && (
                <div className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
                  <a
                    href={selected.reference.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-4"
                  >
                    Inspired by {selected.reference.label}{" "}
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                  <p>
                    Existing rlz-ui parts only. CardFrame is not included yet.
                  </p>
                </div>
              )}
              <div
                data-showcase-theme={selected.id}
                className="my-4 flex gap-2"
                aria-label={`${selected.label} color palette`}
              >
                {["background", "primary", "accent", "foreground"].map(
                  (name) => (
                    <span
                      key={name}
                      className="size-8 rounded-md border"
                      style={{ background: `var(--${name})` }}
                    />
                  )
                )}
              </div>
              <dl className="hidden space-y-4 text-xs lg:block">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Corner radius</dt>
                  <dd>{selected.preset.base.layout.radius} rem</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Typeface</dt>
                  <dd>
                    {selected.preset.recommendations?.typography?.fontSans}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Shadows</dt>
                  <dd>{selected.id === "atelier" ? "Offset" : "Subtle"}</dd>
                </div>
              </dl>
              <Button
                className="mt-6 self-start lg:mt-8"
                size="sm"
                render={<Link href={showcaseCreatorHref(selected.id)} />}
              >
                {selected.id === "default" ? "Open Creator" : "Customize this preset"} <ArrowUpRight aria-hidden="true" />
              </Button>
            </aside>

            <div className="relative min-w-0">
              <BorderFlash
                border="left"
                animation="top"
                dashed
                className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
              />
              <BorderFlash
                border="top"
                animation="right"
                dashed
                className="pointer-events-none absolute inset-0 z-10 lg:hidden"
              />
              <GridIntersection className="left-0 top-0" />
              <GridIntersection className="left-0 top-full hidden lg:block" />
              <GridIntersection className="left-full top-0 lg:hidden" />
              <div
                data-preset-demo={selected.id}
                data-showcase-theme={selected.id}
                style={{
                  fontFamily: "var(--font-sans)",
                  letterSpacing: "var(--tracking-normal)",
                }}
                className={`${styles.canvas} min-w-0 bg-background text-foreground`}
              >
                <div className="p-6 md:p-8 xl:p-10">
                  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="mb-1 text-xs text-muted-foreground">
                        YOUR NEXT BIG IDEA
                      </p>
                      <h3
                        className="text-2xl font-semibold tracking-tight"
                        style={{
                          fontFamily: "var(--font-heading, var(--font-sans))",
                        }}
                      >
                        A little more you.
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        A workspace for the things you want to make.
                      </p>
                    </div>
                    <span
                      data-preview-surface
                      className="rounded-full border bg-secondary px-2.5 py-1 text-[11px]"
                    >
                      Personal workspace
                    </span>
                  </div>

                  <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
                    <div className="space-y-4">
                      <Card
                        data-preview-surface
                        className={cn(part("card"), "text-card-foreground")}
                      >
                        <Card.Header
                          className={cn(
                            part("card", "Header"),
                            "flex-row items-center justify-between gap-3"
                          )}
                        >
                          <Card.Title
                            className={cn(
                              part("card", "Title"),
                              "flex items-center gap-2"
                            )}
                          >
                            <Sparkles
                              className="size-4 text-primary"
                              aria-hidden="true"
                            />{" "}
                            Make it happen
                          </Card.Title>
                          <span className="text-xs text-muted-foreground">
                            {completed} / {tasks.length}
                          </span>
                        </Card.Header>
                        <Card.Body className={part("card", "Body")}>
                          <Progress.Root
                            className="mb-5"
                            aria-label="Demo checklist progress"
                            value={completed}
                            max={tasks.length}
                          >
                            <Progress.Track
                              className={part("progress", "Track")}
                            >
                              <Progress.Indicator
                                className={cn(
                                  part("progress", "Indicator"),
                                  "motion-reduce:transition-none"
                                )}
                              />
                            </Progress.Track>
                          </Progress.Root>
                          <div className="space-y-4">
                            {tasks.map((task, index) => (
                              <label
                                key={task.label}
                                className="flex cursor-pointer items-center gap-3 text-sm"
                              >
                                <Checkbox.Root
                                  className={part("checkbox")}
                                  checked={task.complete}
                                  onCheckedChange={(complete) =>
                                    setTasks((previous) =>
                                      previous.map((item, i) =>
                                        i === index
                                          ? { ...item, complete }
                                          : item
                                      )
                                    )
                                  }
                                >
                                  <Checkbox.Indicator
                                    className={part("checkbox", "Indicator")}
                                  >
                                    <Checkbox.Icon
                                      className={part("checkbox", "Icon")}
                                    />
                                  </Checkbox.Indicator>
                                </Checkbox.Root>
                                <span
                                  className={
                                    task.complete
                                      ? "text-muted-foreground line-through"
                                      : ""
                                  }
                                >
                                  {task.label}
                                </span>
                              </label>
                            ))}
                          </div>
                        </Card.Body>
                      </Card>
                      <Card
                        data-preview-surface
                        className={cn(
                          part("card"),
                          "flex-row items-center justify-between gap-3 p-5 text-card-foreground"
                        )}
                      >
                        <div>
                          <p className="text-sm font-medium">
                            Stay in the loop
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            A little heads-up when things change.
                          </p>
                        </div>
                        <Switch.Root
                          className={part("switch")}
                          aria-label="Demo notifications"
                          checked={notifications}
                          onCheckedChange={setNotifications}
                        >
                          <Switch.Thumb className={part("switch", "Thumb")} />
                        </Switch.Root>
                      </Card>
                    </div>

                    <Card
                      data-preview-surface
                      className={cn(part("card"), "text-card-foreground")}
                    >
                      <form
                        onSubmit={createProject}
                        className="flex flex-1 flex-col"
                      >
                        <Card.Header className={part("card", "Header")}>
                          <Card.Title className={part("card", "Title")}>
                            Room for a new idea
                          </Card.Title>
                          <Card.Description
                            className={part("card", "Description")}
                          >
                            Start small. Make it yours. See where it goes.
                          </Card.Description>
                        </Card.Header>
                        <Card.Body
                          className={cn(part("card", "Body"), "flex flex-col")}
                        >
                          <label
                            htmlFor="demo-project-name"
                            className="mb-2 text-xs font-medium"
                          >
                            Project name
                          </label>
                          <Input
                            id="demo-project-name"
                            value={project}
                            onChange={(event) => {
                              setProject(event.target.value);
                              setCreatedProject("");
                            }}
                            required
                            maxLength={80}
                            className={cn(part("input"), "w-full min-w-0")}
                          />
                          <Button
                            type="submit"
                            className={cn(part("button"), "mt-3 w-full")}
                          >
                            <Plus aria-hidden="true" /> Create project
                          </Button>
                          <p
                            role="status"
                            className="mt-4 min-h-9 text-xs leading-relaxed text-muted-foreground"
                          >
                            {createdProject ? (
                              <>
                                <Check
                                  className="mr-1 inline size-3"
                                  aria-hidden="true"
                                />
                                “{createdProject}” created in this demo.
                              </>
                            ) : (
                              "Just a demo. Nothing is saved or sent."
                            )}
                          </p>
                        </Card.Body>
                        <Card.Footer
                          className={cn(
                            part("card", "Footer"),
                            "mt-auto text-[11px] text-muted-foreground"
                          )}
                        >
                          Built with rlz-ui components. Styled by one preset.
                        </Card.Footer>
                      </form>
                    </Card>
                  </div>
                </div>
              </div>
            </div>
          </Tabs.Panel>
        </div>
        <div className="relative">
          <BorderFlash
            border="top"
            animation="left"
            dashed
            className="pointer-events-none absolute inset-0"
          />
          <p className="container py-4 text-xs text-muted-foreground">
            Real components, not a screenshot. Try the controls — colors, type,
            corners and shadows all come from the selected preset.
          </p>
        </div>
      </Tabs>
    </section>
  );
}
