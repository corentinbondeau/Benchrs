import { ReactNode } from "react";
import { Input, InputProps } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, AlertCircle } from "lucide-react";

interface ValidatedInputProps extends InputProps {
  label: string;
  error?: string;
  isValid?: boolean;
  maxLength?: number;
  helperText?: string;
}

export function ValidatedInput({
  label,
  error,
  isValid,
  maxLength,
  helperText,
  value,
  onChange,
  ...props
}: ValidatedInputProps) {
  const charCount = value ? value.toString().length : 0;

  return (
    <div className="space-y-2">
      <Label htmlFor={props.id} className="flex items-center gap-2">
        {label}
        {isValid && <Check className="h-4 w-4 text-green-600" />}
      </Label>
      <div className="relative">
        <Input
          value={value}
          onChange={onChange}
          maxLength={maxLength}
          className={
            isValid
              ? "border-green-200 focus:border-green-500"
              : error
                ? "border-red-200 focus:border-red-500"
                : ""
          }
          {...props}
        />
        {maxLength && (
          <span className="absolute right-3 top-2 text-xs text-muted-foreground">
            {charCount}/{maxLength}
          </span>
        )}
      </div>
      {error && (
        <p className="text-sm text-red-600 flex items-center gap-1">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}
      {helperText && !error && (
        <p className="text-xs text-muted-foreground">{helperText}</p>
      )}
    </div>
  );
}
