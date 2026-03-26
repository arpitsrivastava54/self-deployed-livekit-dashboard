"use client";

import { useFormContext } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface RHFInputProps {
  name: string;
  label?: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  type?: "text" | "email" | "password" | "number" | "tel";
}

export function RHFInput({
  name,
  label,
  description,
  placeholder,
  required = false,
  disabled = false,
  className,
  type = "text",
}: RHFInputProps) {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  const error = errors[name]?.message as string | undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <Label htmlFor={name}>
          {label}
          {required && <span className="ml-1 text-destructive">*</span>}
          {!required && <span className="ml-1 text-muted-foreground">(Optional)</span>}
        </Label>
      )}
      {description && (
        <p className="text-xs font-normal leading-snug text-muted-foreground/80">{description}</p>
      )}
      <Input
        id={name}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(error && "border-destructive")}
        {...register(name)}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
