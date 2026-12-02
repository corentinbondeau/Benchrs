import { ReactNode } from "react";
import { Button, ButtonProps } from "@/components/ui/button";

interface AccessibleButtonProps extends ButtonProps {
  ariaLabel?: string;
  ariaDescription?: string;
  children?: ReactNode;
}

export function AccessibleButton({
  ariaLabel,
  ariaDescription,
  children,
  ...props
}: AccessibleButtonProps) {
  return (
    <Button
      aria-label={ariaLabel}
      aria-describedby={ariaDescription ? `${props.id}-desc` : undefined}
      {...props}
    >
      {children}
      {ariaDescription && (
        <span id={`${props.id}-desc`} className="sr-only">
          {ariaDescription}
        </span>
      )}
    </Button>
  );
}
