import { Radio } from "@rlzee/ui/components/ui/radio-group";
import { Label } from "@rlzee/ui/components/ui/label";

export default function Example() {
  return (
    <Radio.Group aria-label="Select a framework" defaultValue="next">
      <Label>
        <Radio value="next" />
        Next.js
      </Label>
      <Label>
        <Radio value="vite" disabled />
        Vite (disabled)
      </Label>
      <Label>
        <Radio value="astro" />
        Astro
      </Label>
    </Radio.Group>
  );
}
