import type { Viewport } from "next";
import { Suspense } from "react";
import { Inbox } from "@/components/messages/inbox";
import { Messenger } from "@/components/messages/messenger";
import { InboxSkeleton } from "@/components/messages/message-skeletons";
import { serverGet } from "@/lib/api/server";
import type { Conversation, CurrentUser, CursorPage } from "@/lib/api/types";
import { getViewer } from "@/lib/auth/viewer";

/** Lets an Android keyboard shrink the page, which keeps the line to write in above it. */
export const viewport: Viewport = { interactiveWidget: "resizes-content" };

/** The inbox streams in and stays mounted while conversations change. */
export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  // The pages send guests to sign in, each with its own way back.
  const viewer = await getViewer();
  return viewer ? (
    <Messenger
      inbox={
        <Suspense fallback={<InboxSkeleton />}>
          <InboxPane viewer={viewer} />
        </Suspense>
      }
    >
      {children}
    </Messenger>
  ) : (
    <main id="main">{children}</main>
  );
}

async function InboxPane({ viewer }: { viewer: CurrentUser }) {
  const first = await serverGet<CursorPage<Conversation>>("/api/v1/conversations");
  return <Inbox initial={first} viewerId={viewer.id} />;
}
