"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { showError } from "@/lib/show-error";

type TryDemoProps = Pick<React.ComponentProps<typeof Button>, "variant" | "size" | "className"> & {
  /** Where the demo opens. */
  returnTo?: string;
};

/** Signs a visitor in as the demo member with one press. Only where the API has a demo: see lib/auth/demo. */
export function TryDemo({ returnTo = "/", ...look }: TryDemoProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [, open, opening] = useActionState(async () => {
    try {
      await api("/auth/demo", { method: "POST" });
    } catch (error) {
      showError(error);
      return;
    }
    // A member starts from an empty cache, never a guest's.
    queryClient.clear();
    router.replace(returnTo);
    router.refresh();
  }, undefined);

  // A form, because React answers one sent before the page woke up. A press on a plain button is lost.
  return (
    <form action={open} className="contents">
      <Button type="submit" disabled={opening} aria-busy={opening} {...look}>
        {opening ? "Opening the demo…" : "Try the demo"}
      </Button>
    </form>
  );
}
