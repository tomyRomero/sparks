import type { Profile } from "@/lib/api/types";

const parts = ["start", "people"] as const;
export type FirstVisitPart = (typeof parts)[number];

const NEW_FOR = 30 * 24 * 60 * 60 * 1000;

/** A cookie, because the server has to know what was put away. */
export const firstVisitCookie = (memberId: number) => `sparks_first_visit_${memberId}`;

export function readHidden(cookie: string | undefined): FirstVisitPart[] {
  const hidden = cookie?.split(".") ?? [];
  return parts.filter((part) => hidden.includes(part));
}

export function isFirstVisit(profile: Profile, now = Date.now()): boolean {
  const done = profile.avatarUrl !== null && profile.followingCount > 0 && profile.postCount > 0;
  return !done && now - Date.parse(profile.joinedAt) < NEW_FOR;
}
