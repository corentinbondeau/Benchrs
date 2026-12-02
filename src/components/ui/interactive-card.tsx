import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface InteractiveCardProps {
  title?: string;
  children: ReactNode;
  onClick?: () => void;
  hover?: boolean;
  className?: string;
}

export function InteractiveCard({
  title,
  children,
  onClick,
  hover = true,
  className,
}: InteractiveCardProps) {
  const baseClass = "transition-all duration-200";
  const hoverClass =
    hover && onClick
      ? "hover:shadow-lg hover:-translate-y-1 cursor-pointer"
      : "";
  const activeClass = onClick ? "active:scale-95" : "";

  return (
    <Card
      className={`${baseClass} ${hoverClass} ${activeClass} ${className}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                onClick();
              }
            }
          : undefined
      }
    >
      {title && <CardHeader><CardTitle>{title}</CardTitle></CardHeader>}
      <CardContent>{children}</CardContent>
    </Card>
  );
}
