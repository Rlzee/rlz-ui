import { Card } from "@rlzee/ui/components/ui/card";
import { Form } from "@rlzee/ui/components/ui/form";
import { Field } from "@rlzee/ui/components/ui/field";
import { Input } from "@rlzee/ui/components/ui/input";
import { Select } from "@rlzee/ui/components/ui/select";
import { Button } from "@rlzee/ui/components/ui/button";
import { CircleAlert } from "lucide-react";

const frameworkOptions = [
  { label: "Next.js", value: "next" },
  { label: "Vite", value: "vite" },
  { label: "Remix", value: "remix" },
  { label: "Astro", value: "astro" },
];

export default function Example() {
  return (
    <Card className="w-full max-w-xs">
      <Card.Header>
        <Card.Title>Create project</Card.Title>
        <Card.Description>
          Deploy your new project in one-click.
        </Card.Description>
      </Card.Header>
      <Card.Body>
        <Form
          className="flex w-full flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <Field>
            <Field.Label>Name</Field.Label>
            <Input placeholder="Name of your project" type="text" />
          </Field>
          <Button className="w-full" type="submit">
            Deploy
          </Button>
        </Form>
      </Card.Body>
      <Card.Footer>
        <div className="flex gap-1 text-muted-foreground text-xs">
          <CircleAlert className="size-3 h-lh shrink-0" />
          <p>This will take a few seconds to complete.</p>
        </div>
      </Card.Footer>
    </Card>
  );
}
