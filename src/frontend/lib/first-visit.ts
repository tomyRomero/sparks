import type { Profile } from "@/lib/api/types";

/** The parts of a member's first visit they can put away. */
const parts = ["start", "people"] as const;
export type FirstVisitPart = (typeof parts)[number];

const NEW_FOR = 30 * 24 * 60 * 60 * 1000;

/** What a member put away is kept in a cookie of their own, so the server never draws it. */
export const firstVisitCookie = (memberId: number) => `sparks_first_visit_${memberId}`;

export function readHidden(cookie: string | undefined): FirstVisitPart[] {
  const hidden = cookie?.split(".") ?? [];
  return parts.filter((part) => hidden.includes(part));
}

/** Whether someone who joined lately still has a first step to take. */
export function isFirstVisit(profile: Profile, now = Date.now()): boolean {
  const done = profile.avatarUrl !== null && profile.followingCount > 0 && profile.postCount > 0;
  return !done && now - Date.parse(profile.joinedAt) < NEW_FOR;
}
