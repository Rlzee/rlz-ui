import { Select } from "@rlzee/ui/components/ui/select";

const fonts = [
  { label: "Sans-serif", value: "sans" },
  { label: "Serif", value: "serif" },
  { label: "Monospace", value: "mono" },
];

const sizes = [
  { size: "xs", label: "Extra Small" },
  { size: "sm", label: "Small" },
  { size: "md", label: "Medium" },
  { size: "lg", label: "Large" },
  { size: "xl", label: "Extra Large" },
] as const;

export default function Example() {
  return (
    <div className="flex flex-col gap-3">
      {sizes.map(({ size, label }) => (
        <Select key={size} items={fonts}>
          <Select.Trigger size={size} className="w-60">
            <Select.Value placeholder={label} />
            <Select.Icon />
          </Select.Trigger>
          <Select.Content>
            <Select.List>
              {fonts.map(({ label, value }) => (
                <Select.Item key={value} value={value}>
                  {label}
                </Select.Item>
              ))}
            </Select.List>
          </Select.Content>
        </Select>
      ))}
    </div>
  );
}
