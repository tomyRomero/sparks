"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { NewPasswordField } from "@/components/auth/new-password-field";
import { CharacterCount } from "@/components/ui/character-count";
import { Field, fieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { useField, useRefusedFocus } from "@/lib/forms";
import { limits } from "@/lib/limits";
import { useUsernameStatus } from "@/lib/queries/username";
import { displayNameProblem, emailProblem, passwordProblem, usernameProblem } from "@/lib/validation";

type Values = { displayName: string; username: string; email: string; password: string };
type State = {
  values?: Values;
  /** What the API had against each of them. */
  refused?: Partial<Values>;
  error?: string;
  signedIn?: boolean;
};

const order = ["displayName", "username", "email", "password"] as const;

export function SignUpForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const displayName = useField("", displayNameProblem);
  const username = useField("", usernameProblem);
  const email = useField("", emailProblem);
  const password = useField("", passwordProblem);
  const usernameStatus = useUsernameStatus(username.value, !username.problem);

  const [state, signUp, pending] = useActionState<State, FormData>(async (_, form) => {
    const values: Values = {
      displayName: String(form.get("displayName")).trim(),
      username: String(form.get("username")).trim(),
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    };
    try {
      await api("/auth/signup", { method: "POST", json: values });
    } catch (error) {
      const refused = refusedFields(error);
      return refused ? { values, refused } : { error: errorMessage(error) };
    }

    queryClient.clear();
    router.replace(returnTo);
    router.refresh();
    return { signedIn: true };
  }, {});
  const { values, refused } = state;
  useRefusedFocus(
    state,
    order.find((field) => refused?.[field]),
  );

  // The API's word on a field holds until that field is changed.
  const refusal = (field: keyof Values, value: string) => (values?.[field] === value ? refused?.[field] : undefined);

  const usernameTaken = usernameStatus === "taken" ? `@${username.value} is taken. Try another.` : undefined;
  const usernameError = username.error ?? usernameTaken ?? refusal("username", username.value.trim());
  const nameError = displayName.error ?? refusal("displayName", displayName.value.trim());
  const emailError = email.error ?? refusal("email", email.value.trim());
  return (
    <AuthForm
      action={signUp}
      fields={[
        ["displayName", displayName],
        ["username", username, usernameTaken],
        ["email", email],
        ["password", password],
      ]}
      error={state.error}
      submit="Create account"
      busy={pending || state.signedIn === true}
      busyLabel="Creating your account…"
    >
      <Field
        id="displayName"
        label="Name"
        error={nameError}
        aside={<CharacterCount length={displayName.value.length} max={limits.displayNameMax} />}
      >
        <Input
          id="displayName"
          name="displayName"
          autoComplete="name"
          required
          maxLength={limits.displayNameMax}
          {...displayName.props}
          {...fieldDescription("displayName", nameError)}
        />
      </Field>
      <Field
        id="username"
        label="Username"
        error={usernameError}
        success={usernameStatus === "free" ? `@${username.value} is free` : undefined}
        hint={
          usernameStatus === "checking"
            ? `Checking @${username.value}…`
            : `${limits.usernameMin} to ${limits.usernameMax} letters, digits or underscores`
        }
        live
      >
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={limits.usernameMax}
          {...username.props}
          {...fieldDescription("username", usernameError, "message")}
        />
      </Field>
      <Field id="email" label="Email" error={emailError}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={limits.emailMax}
          {...email.props}
          {...fieldDescription("email", emailError)}
        />
      </Field>
      <NewPasswordField label="Password" field={password} refused={refusal("password", password.value)} />
    </AuthForm>
  );
}

/** Which fields an error is about, or nothing when it isn't about one. */
function refusedFields(error: unknown): Partial<Values> | undefined {
  if (!(error instanceof ApiError)) return undefined;
  if (error.code === "USERNAME_TAKEN") return { username: error.message };
  if (error.code === "EMAIL_TAKEN") return { email: error.message };
  const refused = Object.fromEntries(order.map((field) => [field, error.fieldError(field)]));
  return order.some((field) => refused[field]) ? refused : undefined;
}
