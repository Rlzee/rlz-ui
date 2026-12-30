import { Group } from "@rlzee/ui/components/ui/group";
import { Button } from "@rlzee/ui/components/ui/button";
import { Input } from "@rlzee/ui/components/ui/input";
import { InputGroup } from "@rlzee/ui/components/ui/input-group";
import { Paperclip, AudioLines } from "lucide-react";

export default function Example() {
  return (
    <Group
      aria-label="Message composer"
      className="[--radius-lg:9999px] [--radius:9999rem]"
    >
      <Group>
        <Button size="icon-md" variant="outline">
          <Paperclip aria-hidden="true" />
        </Button>
      </Group>
      <Group>
        <InputGroup>
          <Input placeholder="Send a message" />
          <InputGroup.Addon align="inline-end">
            <Button size="icon-xs" variant="ghost">
              <AudioLines />
            </Button>
          </InputGroup.Addon>
        </InputGroup>
      </Group>
    </Group>
  );
}
