import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ActionCardProps {
  title: string;
  status?: {
    label: string;
    variant?: "default" | "secondary" | "destructive" | "outline";
  };
  children: ReactNode;
  primaryAction?: {
    label: string;
    onClick: () => void;
    loading?: boolean;
  };
  secondaryActions?: Array<{
    label: string;
    onClick: () => void;
    variant?: "outline" | "ghost";
  }>;
  className?: string;
}

export function ActionCard({
  title,
  status,
  children,
  primaryAction,
  secondaryActions,
  className,
}: ActionCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{title}</CardTitle>
          {status && (
            <Badge variant={status.variant || "secondary"}>
              {status.label}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {children}

        {/* Primary action - full width */}
        {primaryAction && (
          <Button
            className="w-full"
            onClick={primaryAction.onClick}
            disabled={primaryAction.loading}
          >
            {primaryAction.label}
          </Button>
        )}

        {/* Secondary actions - side by side */}
        {secondaryActions && secondaryActions.length > 0 && (
          <div className="flex gap-2">
            {secondaryActions.map((action, idx) => (
              <Button
                key={idx}
                variant={action.variant || "outline"}
                className="flex-1"
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
