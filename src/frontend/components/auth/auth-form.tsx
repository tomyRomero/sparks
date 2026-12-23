import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { type FormField, stopIfInvalid } from "@/lib/forms";

type AuthFormProps = {
  action: (form: FormData) => void;
  /** What's checked before it's sent. */
  fields: FormField[];
  /** What went wrong that isn't one field's fault. */
  error?: string;
  submit: string;
  busy: boolean;
  /** What the button says meanwhile: "Signing in…" */
  busyLabel: string;
  children: React.ReactNode;
};

/** A few fields and the one button under them. */
export function AuthForm({ action, fields, error, submit, busy, busyLabel, children }: AuthFormProps) {
  return (
    <form action={action} noValidate onSubmit={(event) => stopIfInvalid(event, fields)} className="grid gap-5">
      {children}
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button type="submit" size="lg" disabled={busy} aria-busy={busy} className="mt-1 w-full wide:h-13.5">
        {busy ? busyLabel : submit}
      </Button>
    </form>
  );
}
