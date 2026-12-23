import { cn } from "@/lib/utils";
import { CheckIcon, WarningIcon } from "./icons";

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  success?: string;
  hint?: string;
  /** Beside the label, at the end of its row: a character count, say. */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

const messageStyle = "flex items-start gap-1.75 text-[15px]/[1.4] text-pretty";

/**
 * Label, control, and one message: error, else success, else hint. The input
 * should take aria-invalid and aria-describedby from `fieldDescription`.
 */
export function Field({ id, label, error, success, hint, aside, className, children }: FieldProps) {
  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px]/[1.3] font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-message`} className={cn(messageStyle, "text-like")}>
          <WarningIcon className="mt-px size-[19px]" />
          {error}
        </p>
      ) : success ? (
        <p id={`${id}-message`} className={messageStyle}>
          <CheckIcon className="mt-px size-[19px] text-here" />
          {success}
        </p>
      ) : hint ? (
        <p id={`${id}-message`} className={cn(messageStyle, "text-soft")}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function fieldDescription(id: string, error?: string, message?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || message ? `${id}-message` : undefined,
  } as const;
}
