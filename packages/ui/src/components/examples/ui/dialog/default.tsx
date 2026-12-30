import { Dialog } from "@rlzee/ui/components/ui/dialog";
import { Field } from "@rlzee/ui/components/ui/field";
import { Input } from "@rlzee/ui/components/ui/input";
import { Button } from "@rlzee/ui/components/ui/button";
import { Form } from "@rlzee/ui/components/ui/form";

export default function Example() {
  return (
    <Dialog>
      <Dialog.Trigger render={<Button variant="outline" />}>
        Open Dialog
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.Title>Edit profile</Dialog.Title>
          <Dialog.Description>
            Make changes to your profile here. Click save when you&apos;re done.
          </Dialog.Description>
        </Dialog.Header>
        <Form className="flex flex-col">
          <Dialog.Body>
            <Field>
              <Field.Label>Name</Field.Label>
              <Input defaultValue="Rlz Lzone" type="text" />
            </Field>
            <Field>
              <Field.Label>Username</Field.Label>
              <Input defaultValue="@rlz.lzone" type="text" />
            </Field>
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="ghost" />}>
              Cancel
            </Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Footer>
        </Form>
      </Dialog.Content>
    </Dialog>
  );
}
