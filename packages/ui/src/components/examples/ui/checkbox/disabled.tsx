import { Checkbox } from "@rlzee/ui/components/ui/checkbox";
import { Label } from "@rlzee/ui/components/ui/label";

export default function Example() {
  return (
    <Label>
      <Checkbox defaultChecked disabled />
      Accept terms and conditions
    </Label>
  );
}
