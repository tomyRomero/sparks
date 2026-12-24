import Link from "next/link";
import { TryDemo } from "@/components/home/try-demo";

const bringThere = (heading: HTMLElement | null) => heading?.focus();

type AuthPageProps = {
  title: string;
  line?: string;
  /** Whether it replaced another step without a page load. If it did, its title takes the focus. */
  replaced?: boolean;
  children: React.ReactNode;
};

export function AuthPage({ title, line, replaced = false, children }: AuthPageProps) {
  return (
    <div className="grid gap-5">
      <h1
        ref={replaced ? bringThere : undefined}
        tabIndex={replaced ? -1 : undefined}
        className="mb-1.5 text-[36px]/[1.05] font-heavy tracking-[-0.032em] text-balance"
      >
        {title}
      </h1>
      {line && <p className="-mt-3.5 text-lead/[1.46] text-balance wrap-anywhere text-soft">{line}</p>}
      {children}
    </div>
  );
}

export function DemoWay({ returnTo }: { returnTo: string }) {
  return <TryDemo variant="secondary" size="lg" returnTo={returnTo} className="-mt-2.5 w-full wide:h-13.5" />;
}

type OtherWayProps = {
  question?: string;
  href: string;
  children: React.ReactNode;
};

export function OtherWay({ question, href, children }: OtherWayProps) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-base text-soft">
      {question}
      <Link href={href} className="inline-flex h-touch items-center font-bold text-blue">
        {children}
      </Link>
    </p>
  );
}
