import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";

/** There's nothing at this address. */
export function NothingHere({ className }: { className?: string }) {
  return (
    <Empty
      as="h1"
      line="Nothing here."
      hint="It was deleted, or the link is wrong."
      action={
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
      }
      className={className}
    />
  );
}
