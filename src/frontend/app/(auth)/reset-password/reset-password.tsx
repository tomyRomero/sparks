"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage, OtherWay } from "@/components/auth/auth-page";
import { NewPasswordField } from "@/components/auth/new-password-field";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { useField, useRefusedFocus } from "@/lib/forms";
import { passwordProblem } from "@/lib/validation";

type State = {
  /** The password the API turned down, and why. */
  refused?: { password: string; reason: string };
  error?: string;
  linkExpired?: boolean;
  done?: boolean;
};

export function ResetPassword({ token }: { token: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const password = useField("", passwordProblem);
  const [state, reset, pending] = useActionState<State, FormData>(async (_, form) => {
    const chosen = String(form.get("password"));
    try {
      await api("/auth/reset-password", { method: "POST", json: { token, password: chosen } });
    } catch (error) {
      if (error instanceof ApiError && error.code === "INVALID_RESET_LINK") return { linkExpired: true };
      const reason = error instanceof ApiError && error.fieldError("password");
      return reason ? { refused: { password: chosen, reason } } : { error: errorMessage(error) };
    }

    // It signs them out here too.
    queryClient.clear();
    router.replace("/sign-in?reset=1");
    router.refresh();
    return { done: true };
  }, {});
  useRefusedFocus(state, state.refused && "password");

  if (state.linkExpired) return <OldLink replaced />;
  return (
    <AuthPage title="Choose a new password">
      <AuthForm
        action={reset}
        fields={[["password", password]]}
        error={state.error}
        submit="Save password"
        busy={pending || state.done === true}
        busyLabel="Saving…"
      >
        <NewPasswordField
          label="New password"
          field={password}
          refused={state.refused?.password === password.value ? state.refused.reason : undefined}
        />
        <p className="text-label/[1.46] text-soft">You’ll be signed out everywhere else.</p>
      </AuthForm>
    </AuthPage>
  );
}

/** For a link that ran out, was used, or lost its end on the way. */
export function OldLink({ replaced }: { replaced?: boolean }) {
  return (
    <AuthPage
      replaced={replaced}
      title="This link is too old"
      line="Links work for an hour. Get a new one and open it from the email."
    >
      <Button asChild size="lg" className="mt-1 w-full wide:h-13.5">
        <Link href="/forgot-password">Send a new link</Link>
      </Button>
      <OtherWay href="/sign-in">Back to sign in</OtherWay>
    </AuthPage>
  );
}
