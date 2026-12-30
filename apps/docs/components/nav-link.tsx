import { Button, type ButtonProps } from "@rlzee/ui/components/ui/button";
import Link from "next/link";

import { cn } from "@rlzee/ui/lib/cn";

export function NavLink({
  href,
  isActive,
  children,
  variant = "link",
}: {
  href: string;
  children: React.ReactNode;
  isActive?: boolean;
  variant?: ButtonProps["variant"];
}) {
  return (
    <Button
      variant={variant}
      size="sm"
      className={
        variant === "link"
          ? "px-2 hover:no-underline text-muted-foreground"
          : ""
      }
      render={<Link href={href} prefetch={href.startsWith("/preset/") ? false : undefined} className={cn(isActive && "text-primary")} />}
    >
      {children}
    </Button>
  );
}
