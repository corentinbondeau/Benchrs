import { ReactNode, ButtonHTMLAttributes } from "react";
import { Button } from "@/components/ui/button";

interface AccessibleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ariaLabel?: string;
  ariaDescription?: string;
  children?: ReactNode;
}

export function AccessibleButton({
  ariaLabel,
  ariaDescription,
  children,
  id,
  ...props
}: AccessibleButtonProps) {
  return (
    <Button
      aria-label={ariaLabel}
      aria-describedby={ariaDescription && id ? `${id}-desc` : undefined}
      id={id}
      {...props}
    >
      {children}
      {ariaDescription && id && (
        <span id={`${id}-desc`} className="sr-only">
          {ariaDescription}
        </span>
      )}
    </Button>
  );
}
