import Link from "next/link";
import { ShownSparks } from "@/components/auth/shown-sparks";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wide:grid wide:grid-cols-2 wide:items-start wide:gap-x-12 wide:p-6">
      <div className="flex flex-col px-gutter pb-10 wide:min-h-[calc(100dvh-3rem)] wide:p-0">
        <header className="flex wide:ml-15.5">
          <Link href="/" aria-label="Sparks home" className="flex h-head items-center wide:h-11">
            <Logo />
          </Link>
        </header>
        <main className="mx-auto mt-7 w-full max-w-100 md:mt-18 wide:my-auto wide:pt-2 wide:pb-11">{children}</main>
      </div>
      <ShownSparks />
    </div>
  );
}
