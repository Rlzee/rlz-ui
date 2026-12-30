import { Select } from "@rlzee/ui/components/ui/select";
import { ChevronDown, ChevronUp } from "lucide-react";

const items = Array.from({ length: 30 }, (_, index) => ({
  label: `Option ${index + 1}`,
  value: String(index + 1),
}));

export default function Example() {
  return (
    <Select items={items}>
      <Select.Trigger className="max-w-50 w-full">
        <Select.Value placeholder="Select an option" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content className="max-h-60">
        <Select.ScrollUp className="absolute bg-popover text-popover-foreground">
          <ChevronUp className="size-4" />
        </Select.ScrollUp>
        <Select.List scrollArea={false}>
          {items.map(({ label, value }) => (
            <Select.Item key={value} value={value}>
              {label}
            </Select.Item>
          ))}
        </Select.List>
        <Select.ScrollDown className="absolute bg-popover text-popover-foreground">
          <ChevronDown className="size-4" />
        </Select.ScrollDown>
      </Select.Content>
    </Select>
  );
}
