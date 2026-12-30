import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@rlzee/ui/components/ui/button";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for does not exist or has been moved.",
};

export default function NotFound() {
  return (
    <AppShell>
      <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center md:py-24">
        <h1 className="text-6xl font-medium tracking-tight">404</h1>
        <h2 className="mt-3 text-2xl font-semibold">Page not found</h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
          <br />
          Check the URL or head back home.
        </p>
        <Button className="mt-8" render={<Link href="/" />}>
          <ArrowLeft />
          Back to home
        </Button>
      </section>
    </AppShell>
  );
}
