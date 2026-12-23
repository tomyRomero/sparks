"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";
import { ComposeLink } from "@/components/compose/compose-link";
import { WHO_TO_FOLLOW, WhoToFollow } from "@/components/profile/who-to-follow";
import { Button } from "@/components/ui/button";
import { BoltIcon, CheckIcon, PersonAddIcon, PictureIcon } from "@/components/ui/icons";
import type { Member, Profile } from "@/lib/api/types";
import { type FirstVisitPart, firstVisitCookie } from "@/lib/first-visit";
import { savePreference } from "@/lib/preferences";
import { useProfile } from "@/lib/queries/follows";
import { queryKeys } from "@/lib/queries/keys";
import { useFeedFilter } from "./feed-tabs";

type FirstVisitProps = {
  profile: Profile;
  suggestions: Member[];
  /** What the member has put away. */
  hidden: FirstVisitPart[];
};

/** What to do first, for someone who just joined: three small steps, and a few people to follow. */
export function FirstVisit({ profile, suggestions, hidden: initiallyHidden }: FirstVisitProps) {
  const [hidden, setHidden] = useState(initiallyHidden);
  const [{ following }] = useFeedFilter();
  const change = (next: FirstVisitPart[]) => {
    setHidden(next);
    savePreference(firstVisitCookie(profile.id), next.join("."));
  };
  const hide = (part: FirstVisitPart) => change([...hidden, part]);
  const showPeople = () => {
    change(hidden.filter((part) => part !== "people"));
    // The section is there after this render.
    requestAnimationFrame(() => document.getElementById(WHO_TO_FOLLOW)?.scrollIntoView({ block: "center" }));
  };

  return (
    <>
      {!hidden.includes("start") && (
        <Section title="Start here" onHide={() => hide("start")} className="px-gutter pt-1.5 pb-5">
          <Steps profile={profile} onSeePeople={showPeople} />
        </Section>
      )}
      {/* Following with nobody in it lists them itself. */}
      {!hidden.includes("people") && !following && suggestions.length > 0 && (
        <Section title="People to follow" onHide={() => hide("people")} className="px-gutter pb-6.5">
          <WhoToFollow initial={suggestions} />
        </Section>
      )}
    </>
  );
}

type SectionProps = { title: string; onHide: () => void; className: string; children: React.ReactNode };

function Section({ title, onHide, className, children }: SectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`${className} md:px-0 wide:pt-7 wide:pb-6.5`}>
      <header className="flex items-center justify-between">
        <h2 id={id} className="text-section">
          {title}
        </h2>
        <Button variant="ghost" size="sm" onClick={onHide} className="-mr-3 px-3 font-semibold">
          Hide <span className="sr-only">{title}</span>
        </Button>
      </header>
      {children}
    </section>
  );
}

function Steps({ profile: initial, onSeePeople }: { profile: Profile; onSeePeople: () => void }) {
  const profile = useProfile(initial);
  const { data: suggestions } = useQuery<Member[]>({ queryKey: queryKeys.suggestions, enabled: false });
  const follows = profile.followingCount > 0 || suggestions?.some((member) => member.followedByMe);
  return (
    <ul className="wide:mt-2.5 wide:grid wide:grid-cols-3 wide:gap-x-8.5">
      <Step
        icon={<PictureIcon />}
        title="Add your picture"
        hint="So people know who’s talking."
        done={profile.avatarUrl !== null}
      >
        <Link href="/settings/profile">Choose</Link>
      </Step>
      <Step
        icon={<PersonAddIcon />}
        title="Follow someone"
        hint="Their sparks show under Following."
        done={follows === true}
      >
        <button type="button" onClick={onSeePeople}>
          See people
        </button>
      </Step>
      <Step icon={<BoltIcon />} title="Share a spark" hint="One sentence is enough." done={profile.postCount > 0}>
        <ComposeLink>New spark</ComposeLink>
      </Step>
    </ul>
  );
}

type StepProps = {
  icon: React.ReactNode;
  title: string;
  hint: string;
  done: boolean;
  /** The way to do it, a link or a button. */
  children: React.ReactNode;
};

function Step({ icon, title, hint, done, children }: StepProps) {
  return (
    <li className="grid min-h-18 grid-cols-[46px_minmax(0,1fr)_auto] items-center gap-x-3 py-1.5 wide:grid-cols-[50px_minmax(0,1fr)] wide:items-start wide:gap-x-3.5 wide:py-0">
      <span
        aria-hidden
        className="grid size-11.5 place-items-center rounded-full bg-say wide:row-span-2 wide:size-12.5 [&_svg]:size-5.75"
      >
        {done ? <CheckIcon className="text-here" /> : icon}
      </span>
      <div>
        <h3 className={`text-name font-bold wide:pt-0.75 ${done ? "text-soft" : ""}`}>{title}</h3>
        <p className="text-small/[1.35] text-pretty text-soft">{done ? "Done" : hint}</p>
      </div>
      {!done && (
        <Button asChild variant="secondary" className="wide:col-start-2 wide:mt-3 wide:justify-self-start">
          {children}
        </Button>
      )}
    </li>
  );
}
