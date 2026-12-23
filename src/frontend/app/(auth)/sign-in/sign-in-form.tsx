"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { Field, fieldDescription } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { useField, useRefusedFocus } from "@/lib/forms";
import { limits } from "@/lib/limits";
import { clearSessionEnded } from "@/lib/show-error";
import { requiredProblem } from "@/lib/validation";

type Tried = { identifier: string; password: string };
type State = {
  /** What the API didn't recognise. */
  refused?: Tried;
  error?: string;
  signedIn?: boolean;
};

const needsIdentifier = requiredProblem("Enter your email or username.");
const needsPassword = requiredProblem("Enter your password.");

export function SignInForm({ returnTo, passwordReset }: { returnTo: string; passwordReset: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const identifier = useField("", needsIdentifier);
  const password = useField("", needsPassword);
  // They've come to do what the message asks.
  useEffect(clearSessionEnded, []);
  const [state, signIn, pending] = useActionState<State, FormData>(async (_, form) => {
    const tried: Tried = {
      identifier: String(form.get("identifier")).trim(),
      password: String(form.get("password")),
    };
    try {
      await api("/auth/login", { method: "POST", json: tried });
    } catch (error) {
      if (error instanceof ApiError && error.code === "INVALID_CREDENTIALS") return { refused: tried };
      return { error: errorMessage(error) };
    }

    // A new member starts from an empty cache, never the last one's likes and counts.
    queryClient.clear();
    router.replace(returnTo);
    router.refresh();
    return { signedIn: true };
  }, {});
  useRefusedFocus(state, state.refused && "password");

  // It holds until either of the two is changed, and never says which of them was wrong.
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
      // Still busy after the answer, until the next page replaces this one.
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
