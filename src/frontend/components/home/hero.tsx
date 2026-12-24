import Link from "next/link";
import { TypingDots } from "@/components/comments/bubble";
import { Avatar } from "@/components/ui/avatar";
import { SearchIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { WayIn } from "./way-in";

export function Hero({ children }: { children: React.ReactNode }) {
  return (
    <section className="px-gutter pt-3.5 pb-12 md:px-0 md:pb-7.5 wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))] wide:items-end wide:pt-2.5 wide:pb-10">
      <div className="mb-4 flex h-12 items-center justify-between wide:col-span-full wide:h-14.5">
        <div aria-hidden className="flex items-center">
          {children}
          <TypingDots className="ml-1.5" />
        </div>
        <Link
          href="/search"
          aria-label="Search"
          className="-mr-2.75 grid size-control place-items-center rounded-full wide:hidden"
        >
          <SearchIcon />
        </Link>
      </div>
      <h1 className="text-display text-balance">Share an idea before it’s finished.</h1>
      <div className="wide:pl-4">
        <p className="mt-3 text-intro text-pretty text-soft wide:mt-0 wide:mb-5">
          A film, a book, a joke, a haiku. Say it in one sentence and Sparks drafts the rest.
        </p>
        <WayIn size="lg" className="hidden h-13.5 wide:inline-flex" />
      </div>
    </section>
  );
}

const faceStyle = "-ml-3.25 rounded-full border-3 border-wall first:-ml-0.75 wide:-ml-3.75";
const coveredFaceStyle = "[&_[data-initials]]:-translate-x-1.25 wide:[&_[data-initials]]:-translate-x-1.5";

export function HeroFaces({ people }: { people: UserSummary[] }) {
  return people.map(({ id, displayName, avatarUrl }, index) => (
    <Avatar
      key={id}
      name={displayName}
      src={avatarUrl}
      size={[48, 58]}
      className={cn(faceStyle, index < people.length - 1 && coveredFaceStyle)}
    />
  ));
}

export function HeroFacesSkeleton() {
  return [0, 1, 2, 3, 4].map((index) => <Skeleton key={index} className={`${faceStyle} size-12 wide:size-14.5`} />);
}
