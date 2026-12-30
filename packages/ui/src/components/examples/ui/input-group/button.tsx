import { Input } from "@rlzee/ui/components/ui/input";
import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { Button } from "@rlzee/ui/components/ui/button";

export default function Example() {
  return (
    <InputGroup className="w-64">
      <Input
        aria-label="Enter text"
        placeholder="Enter text"
        type="text"
      />
      <InputGroup.Addon align="inline-end">
        <Button size="xs">Send</Button>
      </InputGroup.Addon>
    </InputGroup>
  );
}
