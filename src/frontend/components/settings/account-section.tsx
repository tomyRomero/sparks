"use client";

import { Button } from "@/components/ui/button";
import { useDiscard } from "@/components/ui/discard";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { isWriting } from "@/lib/show-error";
import { SettingsSection } from "./settings-section";

export function AccountSection() {
  const { signingOut, signOut } = useSignOut();
  const { leave, question } = useDiscard(() => void signOut());
  return (
    <SettingsSection title="Account">
      <Button
        variant="secondary"
        onClick={() => leave(isWriting())}
        disabled={signingOut}
        aria-busy={signingOut}
        className="justify-self-start"
      >
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
      {question}
    </SettingsSection>
  );
}
