"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import type { CurrentUser } from "@/lib/api/types";
import { useEnterAsMember } from "@/lib/auth/enter-leave";
import { showError } from "@/lib/show-error";

type TryDemoProps = Pick<React.ComponentProps<typeof Button>, "variant" | "size" | "className"> & {
  returnTo?: string;
};

/** Only where the API has a demo: see lib/auth/demo. */
export function TryDemo({ returnTo = "/", ...look }: TryDemoProps) {
  const enter = useEnterAsMember();
  const [, open, opening] = useActionState(async () => {
    try {
      enter(await api<CurrentUser>("/auth/demo", { method: "POST" }), returnTo);
    } catch (error) {
      showError(error);
    }
  }, undefined);

  // A form, because React answers one sent before hydration. A press on a plain button would be lost.
  return (
    <form action={open} className="contents">
      <Button type="submit" disabled={opening} aria-busy={opening} {...look}>
        {opening ? "Opening the demo…" : "Try the demo"}
      </Button>
    </form>
  );
}
