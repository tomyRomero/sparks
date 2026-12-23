import { Field, fieldDescription } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import type { FieldState } from "@/lib/forms";
import { limits } from "@/lib/limits";

type NewPasswordFieldProps = {
  label: string;
  field: FieldState;
  /** What the server had against it. */
  refused?: string;
};

const rule = `At least ${limits.passwordMin} characters`;

/** A password being chosen: the one rule is there from the start, and ticked once it's met. */
export function NewPasswordField({ label, field, refused }: NewPasswordFieldProps) {
  const error = field.error ?? refused;
  return (
    <Field id="password" label={label} error={error} success={field.problem ? undefined : rule} hint={rule}>
      <PasswordInput
        id="password"
        name="password"
        autoComplete="new-password"
        required
        {...field.props}
        {...fieldDescription("password", error, rule)}
      />
    </Field>
  );
}
