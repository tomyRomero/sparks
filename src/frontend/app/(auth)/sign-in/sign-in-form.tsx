"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { Field, fieldDescription } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import type { CurrentUser } from "@/lib/api/types";
import { useEnterAsMember } from "@/lib/auth/enter-leave";
import { useField, useRefusedFocus } from "@/lib/forms";
import { limits } from "@/lib/limits";
import { clearSessionEnded } from "@/lib/show-error";
import { requiredProblem } from "@/lib/validation";

type Tried = { identifier: string; password: string };
type State = {
  refused?: Tried;
  error?: string;
  signedIn?: boolean;
};

const needsIdentifier = requiredProblem("Enter your email or username.");
const needsPassword = requiredProblem("Enter your password.");

export function SignInForm({ returnTo, passwordReset }: { returnTo: string; passwordReset: boolean }) {
  const enter = useEnterAsMember();
  const identifier = useField("", needsIdentifier);
  const password = useField("", needsPassword);
  // Takes down the message that asked them to sign in.
  useEffect(clearSessionEnded, []);
  const [state, signIn, pending] = useActionState<State, FormData>(async (_, form) => {
    const tried: Tried = {
      identifier: String(form.get("identifier")).trim(),
      password: String(form.get("password")),
    };
    try {
      enter(await api<CurrentUser>("/auth/login", { method: "POST", json: tried }), returnTo);
      return { signedIn: true };
    } catch (error) {
      if (error instanceof ApiError && error.code === "INVALID_CREDENTIALS") return { refused: tried };
      return { error: errorMessage(error) };
    }
  }, {});
  useRefusedFocus(state, state.refused && "password");

  // The error shows until either field changes, and never says which one was wrong.
  const { refused } = state;
  const stillRefused = refused?.identifier === identifier.value.trim() && refused.password === password.value;
  const passwordError = password.error ?? (stillRefused ? "Those two don’t match. Check them both." : undefined);
  return (
    <AuthForm
      action={signIn}
      fields={[
        ["identifier", identifier],
        ["password", password],
      ]}
      error={state.error}
      submit="Sign in"
      // Stays busy until the next page replaces this one.
      busy={pending || state.signedIn === true}
      busyLabel="Signing in…"
    >
      {passwordReset && !state.error && !refused && (
        <FormMessage tone="success">Your password is changed. Sign in with the new one.</FormMessage>
      )}
      <Field id="identifier" label="Email or username" error={identifier.error}>
        <Input
          id="identifier"
          name="identifier"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={limits.emailMax}
          {...identifier.props}
          {...fieldDescription("identifier", identifier.error)}
        />
      </Field>
      <Field id="password" label="Password" error={passwordError}>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          {...password.props}
          {...fieldDescription("password", passwordError)}
        />
      </Field>
      <Link
        href="/forgot-password"
        className="-mt-3.5 -mb-2 inline-flex h-touch items-center justify-self-start text-label font-bold text-blue"
      >
        Forgot your password?
      </Link>
    </AuthForm>
  );
}
