"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/lib/auth/viewer-provider";
import { TryDemo } from "./try-demo";

type WayInProps = Pick<React.ComponentProps<typeof Button>, "size" | "className">;

/** A visitor's way in: the demo where there is one, or an account of their own. */
export function WayIn(props: WayInProps) {
  if (useDemo()) return <TryDemo {...props} />;
  return (
    <Button asChild {...props}>
      <Link href="/sign-up">Sign up</Link>
    </Button>
  );
}
