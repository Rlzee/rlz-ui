import { Select } from "@rlz/ui/components/ui/select";

const fonts = [
  { label: "Sans-serif", value: "sans" },
  { label: "Serif", value: "serif" },
  { label: "Monospace", value: "mono" },
  { label: "Cursive", value: "cursive" },
];

export default function Example() {
  return (
    <Select items={fonts} multiple>
      <Select.Trigger className="max-w-72 w-full">
        <Select.Value placeholder="Select fonts" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content positionerProps={{ alignItemWithTrigger: false }}>
        <Select.List>
          {fonts.map(({ label, value }) => (
            <Select.Item key={value} value={value}>
              <Select.ItemIndicator />
              <Select.ItemText>{label}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.List>
      </Select.Content>
    </Select>
  );
}
