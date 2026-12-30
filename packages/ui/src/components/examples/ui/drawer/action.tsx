"use client";

import * as React from "react";
import { Drawer } from "@rlzee/ui/components/ui/drawer";
import { Button } from "@rlzee/ui/components/ui/button";
import { Group } from "@rlzee/ui/components/ui/group";

const ACTIONS = [
  "Unfollow",
  "Mute",
  "Add to Favourites",
  "Add to Close Friends",
  "Restrict",
];

export default function Example() {
  const [open, setOpen] = React.useState(false);

  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      swipeDirection="down"
      layout="inset"
    >
      <Drawer.Trigger render={<Button variant="outline" />}>
        Open Drawer actions
      </Drawer.Trigger>
      <Drawer.Panel
        className="w-100 gap-2 bg-transparent border-none"
        showCloseButton={false}
        viewportProps={{
          className: "justify-center",
        }}
      >
        <Drawer.Content>
          <Drawer.Title className="sr-only">Profile actions</Drawer.Title>
          <Drawer.Description className="sr-only">
            Choose an action for this user.
          </Drawer.Description>

          <div className="m-0 list-none p-0" aria-label="Profile actions">
            <Group orientation="vertical" className="w-full">
              {ACTIONS.map((action) => (
                <React.Fragment key={action}>
                  <Button
                    variant="outline"
                    className="w-full"
                    size="lg"
                    onClick={() => setOpen(false)}
                  >
                    {action}
                  </Button>
                  {action !== "Restrict" && <Group.Separator />}
                </React.Fragment>
              ))}
            </Group>
          </div>
        </Drawer.Content>
        <div className="pointer-events-auto overflow-hidden w-full">
          <Button variant="destructive" className="w-full" size="lg">
            Block User
          </Button>
        </div>
      </Drawer.Panel>
    </Drawer>
  );
}
