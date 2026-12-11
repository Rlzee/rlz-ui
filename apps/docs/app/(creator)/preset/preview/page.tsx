import type { Metadata } from "next";
import { PlaygroundCanvas } from "@creator/features/live-preview/components/playground-canvas";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <PlaygroundCanvas />;
}
