import { Listbox } from "@rlzee/ui/components/ui/listbox";

const frameworks = [
  { value: "next", label: "Next.js" },
  { value: "vite", label: "Vite" },
  { value: "astro", label: "Astro" },
];

export default function Example() {
  return (
    <div className="w-56">
      <Listbox defaultValue="next">
        <Listbox.Label className="mb-2">Framework</Listbox.Label>
        <Listbox.List className="rounded-md border bg-popover p-1 shadow-sm">
          {frameworks.map((framework) => (
            <Listbox.Item key={framework.value} value={framework.value}>
              <Listbox.ItemIndicator />
              {framework.label}
            </Listbox.Item>
          ))}
        </Listbox.List>
      </Listbox>
    </div>
  );
}
