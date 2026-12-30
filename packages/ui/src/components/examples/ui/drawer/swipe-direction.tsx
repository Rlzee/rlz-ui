import { Drawer } from "@rlzee/ui/components/ui/drawer";
import { Button } from "@rlzee/ui/components/ui/button";
import { Form } from "@rlzee/ui/components/ui/form";
import { Field } from "@rlzee/ui/components/ui/field";
import { Input } from "@rlzee/ui/components/ui/input";
import { Textarea } from "@rlzee/ui/components/ui/textarea";

export default function Example() {
  return (
    <div className="flex gap-2">
      <Drawer>
        <Drawer.Trigger render={<Button variant="outline" />}>
          Right
        </Drawer.Trigger>
        <Drawer.Panel>
          <Drawer.Header>
            <Drawer.Title>Edit profile</Drawer.Title>
            <Drawer.Description>
              Update your public profile information.
            </Drawer.Description>
          </Drawer.Header>
          <Form className="h-full">
            <Drawer.Body>
              <Field>
                <Field.Label>Name</Field.Label>
                <Input defaultValue="Alice Martin" type="text" />
              </Field>
              <Field>
                <Field.Label>Bio</Field.Label>
                <Textarea
                  rows={3}
                  defaultValue="Product designer focused on design systems."
                />
              </Field>
            </Drawer.Body>
          </Form>
          <Drawer.Footer>
            <Drawer.Close render={<Button variant="ghost" />}>
              Cancel
            </Drawer.Close>
            <Button>Save changes</Button>
          </Drawer.Footer>
        </Drawer.Panel>
      </Drawer>

      <Drawer swipeDirection="left">
        <Drawer.Trigger render={<Button variant="outline" />}>
          Left
        </Drawer.Trigger>
        <Drawer.Panel>
          <Drawer.Header>
            <Drawer.Title>Edit profile</Drawer.Title>
            <Drawer.Description>
              Update your public profile information.
            </Drawer.Description>
          </Drawer.Header>
          <Form className="h-full">
            <Drawer.Body>
              <Field>
                <Field.Label>Name</Field.Label>
                <Input defaultValue="Alice Martin" type="text" />
              </Field>
              <Field>
                <Field.Label>Bio</Field.Label>
                <Textarea
                  rows={3}
                  defaultValue="Product designer focused on design systems."
                />
              </Field>
            </Drawer.Body>
          </Form>
          <Drawer.Footer>
            <Drawer.Close render={<Button variant="ghost" />}>
              Cancel
            </Drawer.Close>
            <Button>Save changes</Button>
          </Drawer.Footer>
        </Drawer.Panel>
      </Drawer>

      <Drawer swipeDirection="down">
        <Drawer.Trigger render={<Button variant="outline" />}>
          Down
        </Drawer.Trigger>
        <Drawer.Panel>
          <Drawer.Header>
            <Drawer.Title>Edit profile</Drawer.Title>
            <Drawer.Description>
              Update your public profile information.
            </Drawer.Description>
          </Drawer.Header>
          <Form className="h-full">
            <Drawer.Body>
              <Field>
                <Field.Label>Name</Field.Label>
                <Input defaultValue="Alice Martin" type="text" />
              </Field>
              <Field>
                <Field.Label>Bio</Field.Label>
                <Textarea
                  rows={3}
                  defaultValue="Product designer focused on design systems."
                />
              </Field>
            </Drawer.Body>
          </Form>
          <Drawer.Footer>
            <Drawer.Close render={<Button variant="ghost" />}>
              Cancel
            </Drawer.Close>
            <Button>Save changes</Button>
          </Drawer.Footer>
        </Drawer.Panel>
      </Drawer>

      <Drawer swipeDirection="up">
        <Drawer.Trigger render={<Button variant="outline" />}>
          Up
        </Drawer.Trigger>
        <Drawer.Panel>
          <Drawer.Header>
            <Drawer.Title>Edit profile</Drawer.Title>
            <Drawer.Description>
              Update your public profile information.
            </Drawer.Description>
          </Drawer.Header>
          <Form className="h-full">
            <Drawer.Body>
              <Field>
                <Field.Label>Name</Field.Label>
                <Input defaultValue="Alice Martin" type="text" />
              </Field>
              <Field>
                <Field.Label>Bio</Field.Label>
                <Textarea
                  rows={3}
                  defaultValue="Product designer focused on design systems."
                />
              </Field>
            </Drawer.Body>
          </Form>
          <Drawer.Footer>
            <Drawer.Close render={<Button variant="ghost" />}>
              Cancel
            </Drawer.Close>
            <Button>Save changes</Button>
          </Drawer.Footer>
        </Drawer.Panel>
      </Drawer>
    </div>
  );
}
