import Link from "next/link";
import { Button } from "@rlzee/ui/components/ui/button";
import { PresetShowcase } from "@/components/home/preset-showcase";
import entrance from "@/components/home/home-entrance.module.css";
import { BorderFlash, BorderFlashBox } from "@/components/border-flash";

export default function IndexPage() {
  return (
    <div className="min-h-[calc(100vh-var(--header-height)-(--header-height))] flex flex-col">
      <main className="flex-1 relative w-full">
        <section
          id="header"
          className="container flex flex-col items-center gap-2 max-w-4xl py-8 justify-center md:py-12 lg:py-20 xl:gap-4 text-center"
        >
          <h1
            className={`${entrance.reveal} text-4xl md:text-5xl xl:text-6xl font-bold`}
          >
            <span className="bg-gradient-to-b from-foreground to-muted-foreground text-transparent bg-clip-text">
              A
            </span>{" "}
            <span className="text-foreground">UI library</span>{" "}
            <span className="bg-gradient-to-b from-foreground to-muted-foreground text-transparent bg-clip-text">
              that grows into
            </span>{" "}
            <span className="text-foreground">your design system.</span>
          </h1>

          {/*<p className="max-w-2xl text-muted-foreground md:text-lg">
            Start with production-ready components. Customize typography, icons,
            animations and presets or build a completely unique UI library
            without starting from scratch.
          </p>*/}

          <div
            className={`${entrance.reveal} ${entrance.actions} flex gap-3 mt-2`}
          >
            <Button render={<Link href="/docs/installation" />}>
              Get Started
            </Button>
            <Button variant="outline" render={<Link href="/docs/components" />}>
              Explore
            </Button>
          </div>
        </section>

        <div className="relative">
          <BorderFlash border="bottom" animation="right" dashed />
          <div className="container pointer-events-none absolute bottom-0 inset-x-0 overflow-visible">
            <BorderFlashBox className="rounded-none absolute -bottom-[3.5px] -left-[11.5px] -ml-1 size-2 bg-background shadow-xs/5 p-0 z-50" />
            <BorderFlashBox className="rounded-none absolute -bottom-[3.5px] -right-[11.5px] -mr-1 size-2 bg-background shadow-xs/5 dark:bg-clip-border p-0 z-50" />
          </div>
        </div>

        <PresetShowcase />
      </main>
    </div>
  );
}
