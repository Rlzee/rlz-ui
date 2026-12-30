import { Listbox } from "@rlzee/ui/components/ui/listbox";

export default function Example() {
  return (
    <div className="w-56">
      <Listbox defaultValue="next">
        <Listbox.Label className="mb-2">Framework</Listbox.Label>
        <Listbox.List className="rounded-md border bg-popover p-1 shadow-sm">
          <Listbox.Group>
            <Listbox.GroupLabel>React</Listbox.GroupLabel>
            <Listbox.Item value="next">
              <Listbox.ItemIndicator />
              Next.js
            </Listbox.Item>
            <Listbox.Item value="remix">
              <Listbox.ItemIndicator />
              Remix
            </Listbox.Item>
          </Listbox.Group>
          <Listbox.Group>
            <Listbox.GroupLabel>Other</Listbox.GroupLabel>
            <Listbox.Item value="vite">
              <Listbox.ItemIndicator />
              Vite
            </Listbox.Item>
            <Listbox.Item value="astro">
              <Listbox.ItemIndicator />
              Astro
            </Listbox.Item>
          </Listbox.Group>
        </Listbox.List>
      </Listbox>
    </div>
  );
}
