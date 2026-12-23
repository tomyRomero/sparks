"use client";

import { Button } from "@/components/ui/button";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { SettingsSection } from "./settings-section";

export function AccountSection() {
  const { signingOut, signOut, question } = useSignOut();
  return (
    <SettingsSection title="Account">
      <Button
        variant="secondary"
        onClick={signOut}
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
