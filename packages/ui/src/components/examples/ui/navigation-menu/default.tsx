import { NavigationMenu } from "@rlzee/ui/components/ui/navigation-menu";

const components = [
  {
    title: "Alert Dialog",
    description: "Confirm actions and surface important messages.",
    href: "#",
  },
  {
    title: "Dialog",
    description: "Display content in a modal overlay.",
    href: "#",
  },
  {
    title: "Popover",
    description: "Show rich content anchored to a trigger.",
    href: "#",
  },
  {
    title: "Tooltip",
    description: "Add short contextual hints on hover or focus.",
    href: "#",
  },
];

const resources = [
  { title: "Documentation", description: "Browse the component docs.", href: "#" },
  { title: "Creator", description: "Customize a preset visually.", href: "#" },
  { title: "Changelog", description: "See what changed recently.", href: "#" },
];

export default function Example() {
  return (
    <NavigationMenu>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>
            Components
            <NavigationMenu.Icon />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <ul className="grid gap-1 sm:grid-cols-2">
              {components.map((component) => (
                <li key={component.title}>
                  <NavigationMenu.Link
                    href={component.href}
                    closeOnClick
                    className="flex h-auto w-full flex-col items-start gap-0.5 whitespace-normal px-2 py-1.5"
                  >
                    <span className="text-sm font-medium">
                      {component.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {component.description}
                    </span>
                  </NavigationMenu.Link>
                </li>
              ))}
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Trigger>
            Resources
            <NavigationMenu.Icon />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <ul className="grid gap-1">
              {resources.map((resource) => (
                <li key={resource.title}>
                  <NavigationMenu.Link
                    href={resource.href}
                    closeOnClick
                    className="flex h-auto w-full flex-col items-start gap-0.5 whitespace-normal px-2 py-1.5"
                  >
                    <span className="text-sm font-medium">
                      {resource.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {resource.description}
                    </span>
                  </NavigationMenu.Link>
                </li>
              ))}
            </ul>
          </NavigationMenu.Content>
        </NavigationMenu.Item>

        <NavigationMenu.Item>
          <NavigationMenu.Link href="#">Pricing</NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>

      <NavigationMenu.Portal>
        <NavigationMenu.Positioner>
          <NavigationMenu.Popup>
            <NavigationMenu.Viewport />
            <NavigationMenu.Arrow />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu>
  );
}
