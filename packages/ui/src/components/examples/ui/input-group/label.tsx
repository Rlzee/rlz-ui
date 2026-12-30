import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { Input } from "@rlzee/ui/components/ui/input";
import { Label } from "@rlzee/ui/components/ui/label";

export default function Example() {
  return (
    <InputGroup className="w-64">
      <InputGroup.Addon align="block-start">
        <Label className="text-foreground" htmlFor="email-1">
          Email
        </Label>
      </InputGroup.Addon>
      <Input id="email-1" placeholder="rlz@example.com" type="email" />
    </InputGroup>
  );
}
