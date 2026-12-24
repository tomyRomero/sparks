"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, fieldDescription } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/problem";
import { useLeaveAsGuest } from "@/lib/auth/enter-leave";
import { expectSessionEnd } from "@/lib/auth/session-end";
import { useRefusedFocus } from "@/lib/forms";
import { SettingsSection } from "./settings-section";

export function DeleteAccount({ sparks }: { sparks: number }) {
  const leave = useLeaveAsGuest();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState<{ error?: string }>({});
  useRefusedFocus(answer, answer.error && "yourPassword");

  function onOpenChange(next: boolean) {
    setAnswer({});
    setOpen(next);
  }

  async function remove(form: FormData) {
    const password = String(form.get("yourPassword"));
    if (!password) {
      setAnswer({ error: "Enter your password." });
      return false;
    }
    // The live connection closes before the answer is back.
    const listenAgain = expectSessionEnd();
    try {
      await api("/users/me/delete", { method: "POST", json: { password } });
    } catch (error) {
      listenAgain();
      setAnswer({ error: errorMessage(error) });
      return false;
    }
    leave("Your account is deleted.");
    // Stays busy until the next page replaces this one.
    await new Promise(() => {});
  }

  return (
    <SettingsSection title="Delete your account">
      <p className="max-w-130 text-base text-pretty text-soft">
        <GoesWithIt sparks={sparks} />
      </p>
      <Button variant="secondary" className="justify-self-start text-like" onClick={() => onOpenChange(true)}>
        Delete account
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        title="Delete your account?"
        description={<GoesWithIt sparks={sparks} />}
        confirmLabel="Delete account"
        onConfirm={remove}
      >
        <Field id="yourPassword" label="Your password" error={answer.error} className="mt-5">
          <PasswordInput
            id="yourPassword"
            name="yourPassword"
            autoComplete="current-password"
            required
            {...fieldDescription("yourPassword", answer.error)}
          />
        </Field>
      </ConfirmDialog>
    </SettingsSection>
  );
}

function GoesWithIt({ sparks }: { sparks: number }) {
  return (
    <>
      Your {sparksAnd(sparks)}comments and your conversations go with it, with everything others wrote in them.{" "}
      <span className="wide:block">This can’t be undone.</span>
    </>
  );
}

function sparksAnd(count: number) {
  if (count === 0) return "";
  return count === 1 ? "spark, your " : `${count} sparks, your `;
}
