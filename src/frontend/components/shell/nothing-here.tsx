import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { LogoBar } from "./logo-bar";

/** There's nothing at this address. */
export function NothingHere({ className }: { className?: string }) {
  return (
    <div className={className}>
      <LogoBar className="wide:hidden" />
      <Empty
        as="h1"
        line="Nothing here."
        hint="It was deleted, or the link is wrong."
        action={
          <Button asChild>
            <Link href="/">Back to home</Link>
          </Button>
        }
        className="pt-15.5 wide:pt-34"
      />
    </div>
  );
}
