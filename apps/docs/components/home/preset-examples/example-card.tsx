"use client";

import type { ReactNode } from "react";
import { Card } from "@rlzee/ui/components/ui/card";
import { cn } from "@rlzee/ui/lib/cn";
import { usePart } from "./preset-context";

export function ExampleCard({
  title,
  description,
  children,
  footer,
  className,
  headerClassName,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  headerClassName?: string;
}) {
  const part = usePart();
  return (
    <Card
      data-preview-surface
      className={cn(part("card"), "min-w-0 text-card-foreground", className)}
    >
      <Card.Header className={cn(part("card", "Header"), headerClassName)}>
        <Card.Title className={part("card", "Title")}>{title}</Card.Title>
        {description && (
          <Card.Description className={part("card", "Description")}>
            {description}
          </Card.Description>
        )}
      </Card.Header>
      <Card.Body className={part("card", "Body")}>{children}</Card.Body>
      {footer && (
        <Card.Footer className={cn(part("card", "Footer"), "block")}>
          {footer}
        </Card.Footer>
      )}
    </Card>
  );
}
