import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

export function LogoBar({ className }: { className?: string }) {
  return (
    <header className={cn("flex h-head items-center px-gutter md:px-0", className)}>
      <Link href="/" aria-label="Sparks home">
        <Logo />
      </Link>
    </header>
  );
}
