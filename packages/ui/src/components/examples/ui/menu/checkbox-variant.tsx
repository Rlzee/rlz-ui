import { Menu } from "@rlzee/ui/components/ui/menu";
import { Button } from "@rlzee/ui/components/ui/button";

export default function Example() {
  return (
    <Menu>
      <Menu.Trigger render={<Button variant="outline" />}>Open</Menu.Trigger>
      <Menu.Content className="w-40">
        <Menu.Arrow />
        <Menu.Group>
          <Menu.GroupLabel>View</Menu.GroupLabel>
          <Menu.CheckboxItem checked variant="solid">
            Show grid
          </Menu.CheckboxItem>
          <Menu.CheckboxItem variant="solid">Show rulers</Menu.CheckboxItem>
        </Menu.Group>
      </Menu.Content>
    </Menu>
  );
}
