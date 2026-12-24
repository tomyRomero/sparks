"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { toast } from "sonner";
import { NewPasswordField } from "@/components/auth/new-password-field";
import { Button } from "@/components/ui/button";
import { Field, fieldDescription } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { stopIfInvalid, useField, useRefusedFocus } from "@/lib/forms";
import { passwordProblem, requiredProblem } from "@/lib/validation";
import { SettingsSection, settingsColumnStyle } from "./settings-section";

type State = {
  refused?: { currentPassword: string; reason: string };
  error?: string;
};

const needsCurrent = requiredProblem("Enter your current password.");

export function ChangePassword() {
  const router = useRouter();
  const current = useField("", needsCurrent);
  const next = useField("", passwordProblem);
  const [state, change, pending] = useActionState<State, FormData>(async (_, form) => {
    const currentPassword = String(form.get("currentPassword"));
    try {
      await api("/users/me/password", {
        method: "PUT",
        json: { currentPassword, newPassword: String(form.get("password")) },
      });
    } catch (error) {
      return error instanceof ApiError && error.code === "WRONG_PASSWORD"
        ? { refused: { currentPassword, reason: error.message } }
        : { error: errorMessage(error) };
    }
    current.clear();
    next.clear();
    toast.success("Password changed");
    // Reloads the list of devices. The others are signed out now.
    router.refresh();
    return {};
  }, {});
  useRefusedFocus(state, state.refused && "currentPassword");

  const { refused } = state;
  const currentError = current.error ?? (refused?.currentPassword === current.value ? refused.reason : undefined);
  return (
    <SettingsSection title="Password">
      <form
        action={change}
        noValidate
        onSubmit={(event) =>
          stopIfInvalid(event, [
            ["currentPassword", current],
            ["password", next],
          ])
        }
        className={settingsColumnStyle}
      >
        <Field id="currentPassword" label="Current password" error={currentError}>
          <PasswordInput
            id="currentPassword"
            name="currentPassword"
            autoComplete="current-password"
            required
            {...current.props}
            {...fieldDescription("currentPassword", currentError)}
          />
        </Field>
        <NewPasswordField label="New password" field={next} />
        {state.error && <FormMessage tone="error">{state.error}</FormMessage>}
        <Button
          type="submit"
          size="lg"
          disabled={pending || !(current.value && next.value)}
          aria-busy={pending}
          className="justify-self-start"
        >
          {pending ? "Saving…" : "Change password"}
        </Button>
      </form>
    </SettingsSection>
  );
}
