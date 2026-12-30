import { Dialog } from "@rlzee/ui/components/ui/dialog";
import { Field } from "@rlzee/ui/components/ui/field";
import { Input } from "@rlzee/ui/components/ui/input";
import { Button } from "@rlzee/ui/components/ui/button";
import { Form } from "@rlzee/ui/components/ui/form";

export default function Example() {
  return (
    <div className="flex gap-2">
      <Dialog variant="default">
        <Dialog.Trigger render={<Button variant="outline" />}>
          Default
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>
              Make changes to your profile here. Click save when you&apos;re
              done.
            </Dialog.Description>
          </Dialog.Header>
          <Form>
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
          </Form>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="ghost" />}>
              Cancel
            </Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>

      <Dialog variant="bare">
        <Dialog.Trigger render={<Button variant="outline" />}>
          Bare
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>
              Make changes to your profile here. Click save when you&apos;re
              done.
            </Dialog.Description>
          </Dialog.Header>
          <Form>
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
          </Form>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="ghost" />}>
              Cancel
            </Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>

      <Dialog variant="bare-bottom">
        <Dialog.Trigger render={<Button variant="outline" />}>
          Bare Bottom
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>
              Make changes to your profile here. Click save when you&apos;re
              done.
            </Dialog.Description>
          </Dialog.Header>
          <Form>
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
          </Form>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="ghost" />}>
              Cancel
            </Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>

      <Dialog variant="bare-top">
        <Dialog.Trigger render={<Button variant="outline" />}>
          Bare Top
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>
              Make changes to your profile here. Click save when you&apos;re
              done.
            </Dialog.Description>
          </Dialog.Header>
          <Form>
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
          </Form>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="ghost" />}>
              Cancel
            </Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </div>
  );
}
