"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Avatar } from "@rlz/ui/components/ui/avatar";
import { Button } from "@rlz/ui/components/ui/button";
import { Input } from "@rlz/ui/components/ui/input";
import { cn } from "@rlz/ui/lib/cn";
import { ExampleCard } from "./example-card";
import { usePart } from "./preset-context";

export function TeamInvitation() {
  const part = usePart();
  const [email, setEmail] = useState("");
  const [invited, setInvited] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (!address) return;
    if (invited.includes(address)) { setMessage("This teammate is already invited."); return; }
    setInvited((previous) => [...previous, address]);
    setMessage(`Invitation added for ${address}. No email was sent.`);
    setEmail("");
  }
  return (
    <ExampleCard title="Better together" description="Give your next idea a great team."
      footer={<p className="text-xs text-muted-foreground">{3 + invited.length} members · Studio workspace</p>}>
      <div className="mb-5 flex -space-x-2">
        {["AM", "JC", "SR"].map((initials) => <Avatar.Root key={initials} className={cn(part("avatar"), "ring-2 ring-card")}><Avatar.Fallback className={part("avatar", "Fallback")}>{initials}</Avatar.Fallback></Avatar.Root>)}
      </div>
      <form onSubmit={invite} className="space-y-3">
        <label htmlFor="demo-invite-email" className="block text-xs font-medium">Invite a teammate</label>
        <Input id="demo-invite-email" type="email" placeholder="name@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={120} className={cn(part("input"), "w-full")} />
        <Button type="submit" className={cn(part("button"), "w-full")}><Plus aria-hidden="true" /> Invite to workspace</Button>
        <p role="status" className="text-xs leading-relaxed text-muted-foreground">{message || "Demo only. No invitations are sent."}</p>
      </form>
    </ExampleCard>
  );
}
