import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { type FormField, stopIfInvalid } from "@/lib/forms";

type AuthFormProps = {
  action: (form: FormData) => void;
  fields: FormField[];
  error?: string;
  submit: string;
  busy: boolean;
  busyLabel: string;
  children: React.ReactNode;
};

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
