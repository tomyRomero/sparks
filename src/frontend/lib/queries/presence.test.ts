import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import type { MemberPresence, Presence } from "@/lib/api/types";
import { sampleMember } from "@/lib/testing/samples";
import { queryKeys } from "./keys";
import { forgetWhosOnline } from "./presence";

it("says nobody is online once there's no network", () => {
  const cache = new QueryClient();
  const lastSeenAt = "2026-12-01T10:00:00Z";
  cache.setQueryData<Presence[]>(queryKeys.presenceOf([4]), [{ userId: 4, online: true, lastSeenAt }]);
  cache.setQueryData<MemberPresence[]>(queryKeys.presenceAround, [{ user: sampleMember(), online: true, lastSeenAt }]);

  forgetWhosOnline(cache);

  expect(cache.getQueryData<Presence[]>(queryKeys.presenceOf([4]))).toEqual([{ userId: 4, online: false, lastSeenAt }]);
  expect(cache.getQueryData<MemberPresence[]>(queryKeys.presenceAround)?.[0].online).toBe(false);
});
