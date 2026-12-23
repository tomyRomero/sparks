"use client";

import { useActionState, useState } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage, OtherWay } from "@/components/auth/auth-page";
import { Button } from "@/components/ui/button";
import { Field, fieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/problem";
import { useField } from "@/lib/forms";
import { limits } from "@/lib/limits";
import { emailProblem } from "@/lib/validation";

export function ForgotPassword() {
  const email = useField("", emailProblem);
  const [step, setStep] = useState<"first" | "sent" | "again">("first");
  const [error, sendLink, pending] = useActionState(async () => {
    try {
      await api("/auth/forgot-password", { method: "POST", json: { email: email.value.trim() } });
      setStep("sent");
    } catch (failure) {
      return errorMessage(failure);
    }
  }, undefined);
  const back = <OtherWay href="/sign-in">Back to sign in</OtherWay>;

  if (step === "sent") {
    // The same answer whether or not the address has an account, so this
    // page can't be used to find out who's a member.
    return (
      <AuthPage
        key={step}
        replaced
        title="Check your email"
        line={`If ${email.value.trim()} has an account, a link is on its way. It works for an hour.`}
      >
        <Button variant="secondary" size="lg" className="mt-1 w-full wide:h-13.5" onClick={() => setStep("again")}>
          Use another email
        </Button>
        {back}
      </AuthPage>
    );
  }

  return (
    <AuthPage
      key={step}
      replaced={step === "again"}
      title="Forgot your password?"
      line="Enter your email and we’ll send you a link to choose a new one."
    >
      <AuthForm
        action={sendLink}
        fields={[["email", email]]}
        error={error}
        submit="Send the link"
        busy={pending}
        busyLabel="Sending…"
      >
        <Field id="email" label="Email" error={email.error}>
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
            {...fieldDescription("email", email.error)}
          />
        </Field>
      </AuthForm>
      {back}
    </AuthPage>
  );
}
