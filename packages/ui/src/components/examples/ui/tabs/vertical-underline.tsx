import { Tabs } from "@rlzee/ui/components/ui/tabs";

export default function Example() {
  return (
    <Tabs
      defaultValue="overview"
      orientation="vertical"
      className="w-full max-w-md gap-4"
    >
      <Tabs.List className="self-start border-e" aria-label="Project settings">
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="activity">Activity</Tabs.Tab>
        <Tabs.Tab value="settings">Settings</Tabs.Tab>
        <Tabs.Indicator variant="underline" />
      </Tabs.List>
      <Tabs.Panel value="overview" className="p-3 text-sm">
        Keep track of your project progress and upcoming milestones.
      </Tabs.Panel>
      <Tabs.Panel value="activity" className="p-3 text-sm">
        See the latest changes and updates from your team.
      </Tabs.Panel>
      <Tabs.Panel value="settings" className="p-3 text-sm">
        Configure your project preferences and team access.
      </Tabs.Panel>
    </Tabs>
  );
}
