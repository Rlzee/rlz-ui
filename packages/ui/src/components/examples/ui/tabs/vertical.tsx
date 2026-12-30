import { Tabs } from "@rlzee/ui/components/ui/tabs";

export default function Example() {
  return (
    <Tabs
      defaultValue="profile"
      orientation="vertical"
      className="w-full max-w-md gap-4"
    >
      <Tabs.List className="self-start" aria-label="Account settings">
        <Tabs.Tab value="profile">
          Profile
        </Tabs.Tab>
        <Tabs.Tab value="billing">
          Billing
        </Tabs.Tab>
        <Tabs.Tab value="team">
          Team
        </Tabs.Tab>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Panel value="profile" className="min-w-0 rounded-lg border p-4">
        <h3 className="text-sm font-medium">Your profile</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Customize your display name, avatar, and public bio.
        </p>
      </Tabs.Panel>
      <Tabs.Panel value="billing" className="min-w-0 rounded-lg border p-4">
        <h3 className="text-sm font-medium">Billing</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your subscription, payment method, and invoices.
        </p>
      </Tabs.Panel>
      <Tabs.Panel value="team" className="min-w-0 rounded-lg border p-4">
        <h3 className="text-sm font-medium">Team members</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Invite collaborators and manage their permissions.
        </p>
      </Tabs.Panel>
    </Tabs>
  );
}
