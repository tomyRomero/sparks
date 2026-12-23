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
  /** The message changes while they type, so a screen reader hears it then. */
  live?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * Label, control, and one message: error, else success, else hint. The input
 * should take aria-invalid and aria-describedby from `fieldDescription`.
 */
export function Field({ id, label, error, success, hint, aside, live, className, children }: FieldProps) {
  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex h-lh items-baseline justify-between gap-3 text-label/[1.3]">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children}
      <div aria-live={live ? "polite" : undefined} className="empty:hidden">
        {(error || success || hint) && (
          <FieldMessage id={`${id}-message`} tone={error ? "error" : success ? "success" : undefined}>
            {error || success || hint}
          </FieldMessage>
        )}
      </div>
    </div>
  );
}

type FieldMessageProps = Omit<React.ComponentProps<"p">, "className"> & { tone?: "error" | "success" };

/** The small line under a field. */
export function FieldMessage({ tone, children, ...props }: FieldMessageProps) {
  return (
    <p
      className={cn(
        "flex items-start gap-1.75 text-label text-balance",
        tone === "error" ? "text-like" : !tone && "text-soft",
      )}
      {...props}
    >
      {tone === "error" && <WarningIcon className="mt-px size-[19px]" />}
      {tone === "success" && <CheckIcon className="mt-px size-[19px] text-here" />}
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  );
}

export function fieldDescription(id: string, error?: string, message?: string) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || message ? `${id}-message` : undefined,
  } as const;
}
