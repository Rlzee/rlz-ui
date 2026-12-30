import { Button, type ButtonProps } from "@rlzee/ui/components/ui/button";
import { useCopyToClipboard } from "@rlzee/ui/hooks/use-copy-to-clipboard";
import { cn } from "@rlzee/ui/lib/cn";
import { Copy, Check } from "lucide-react";

type CopyButtonProps = ButtonProps & {
  code: string;
};

export function CopyButton({
  size = "icon-sm",
  variant = "ghost",
  code,
  className,
  ...props
}: CopyButtonProps) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();

  return (
    <Button
      data-slot="copy-button"
      size={size}
      variant={variant}
      className={cn("text-muted-foreground", className)}
      onClick={() => copyToClipboard(code)}
      {...props}
    >
      <span className="sr-only">Copy</span>
      {isCopied ? <Check className="text-foreground" /> : <Copy />}
    </Button>
  );
}
