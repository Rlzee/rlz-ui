import { Menu } from "@rlzee/ui/components/ui/menu";
import { Button } from "@rlzee/ui/components/ui/button";

export default function Example() {
  return (
    <Menu>
      <Menu.Trigger render={<Button variant="outline" />}>
        Search actions
      </Menu.Trigger>
      <Menu.Content className="w-60">
        <Menu.Input
          aria-label="Filter actions"
          placeholder="Filter actions..."
          clearable
        />
        <Menu.Empty>No actions found.</Menu.Empty>
        <Menu.List>
          <Menu.Item label="Copy link">Copy link</Menu.Item>
          <Menu.Item label="Duplicate">Duplicate</Menu.Item>
          <Menu.Item label="Archive">Archive</Menu.Item>
        </Menu.List>
      </Menu.Content>
    </Menu>
  );
}
