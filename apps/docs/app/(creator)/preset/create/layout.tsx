import { SidebarProvider, SidebarInset } from "@rlzee/ui/components/ui/sidebar";
import { BorderFlashFrame } from "@/components/border-flash";
import { getDocsExplorerSections } from "@/lib/docs.server";
import { Navbar } from "@creator/workspace/components/navbar";
import { Explorer } from "@creator/workspace/components/explorer";
import { PropertiesPanel } from "@creator/workspace/components/properties-panel";
import { CreatorDraftSession } from "@creator/features/draft/components/creator-draft-session";
import { CreatorViewportGate } from "@creator/workspace/components/creator-viewport-gate";
import { CreatorExplorer, CreatorProperties } from "@creator/workspace/components/creator-mode-panels";

export default function Layout({ children }: { children: React.ReactNode }) {
  const sections = getDocsExplorerSections();

  return (
    <CreatorViewportGate>
      <CreatorDraftSession>
        <SidebarProvider
          className="h-svh min-h-0 flex-col overflow-hidden"
          style={{
            "--sidebar-width": "clamp(11rem, 15vw, 16rem)",
            "--creator-properties-width": "clamp(20rem, 25vw, 25rem)",
          } as React.CSSProperties}
        >
          <Navbar />
          <div className="relative mx-2 mb-2 flex min-h-0 flex-1 rounded-md border border-transparent">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px z-20"
            >
              <BorderFlashFrame />
            </div>
            <CreatorExplorer><Explorer sections={sections} /></CreatorExplorer>
            <SidebarInset
              id="playground"
              data-creator-tour="preview"
              className="min-h-0 min-w-0 flex-1 overflow-hidden"
            >
              {children}
            </SidebarInset>
            <CreatorProperties><PropertiesPanel sections={sections} /></CreatorProperties>
          </div>
        </SidebarProvider>
      </CreatorDraftSession>
    </CreatorViewportGate>
  );
}
