"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState } from "react";
import { MemberLine, MemberPicker } from "@/components/messages/member-picker";
import type { Spark } from "@/components/objects/spark";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CheckIcon, LinkIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import type { Conversation, CursorPage, Post, UserSummary } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { useHere } from "@/lib/auth/use-here";
import { useViewer } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { showError, showFailure } from "@/lib/show-error";
import { cn } from "@/lib/utils";
import { SparkLine } from "./spark-line";

type ShareDialogProps = {
  post: Pick<Post, "id"> & Spark;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Delivery = { state: "sending" } | { state: "sent"; conversationId: number } | { state: "failed" };

export function ShareDialog({ post, open, onOpenChange }: ShareDialogProps) {
  const queryClient = useQueryClient();
  const here = useHere();
  const signedIn = useViewer() !== null;
  const [deliveries, setDeliveries] = useState<Record<string, Delivery>>({});
  /** Sent again after a failure, it's still one message. */
  const key = useRef<string>(undefined);
  const [copied, setCopied] = useState(false);
  const recent = useQuery({
    queryKey: queryKeys.recentConversations,
    queryFn: () => api<CursorPage<Conversation>>("/conversations?limit=6"),
    enabled: open && signedIn,
  });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(`/p/${post.id}`, window.location.origin).href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showFailure("Couldn’t copy the link.");
    }
  }

  async function send(username: string) {
    key.current ??= crypto.randomUUID();
    setDeliveries((all) => ({ ...all, [username]: { state: "sending" } }));
    try {
      const conversation = await api<Conversation>("/conversations", { method: "POST", json: { username } });
      await api(`/conversations/${conversation.id}/messages`, {
        method: "POST",
        json: { key: key.current, sharedPostId: post.id },
      });
      setDeliveries((all) => ({ ...all, [username]: { state: "sent", conversationId: conversation.id } }));
      void queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
    } catch (error) {
      setDeliveries((all) => ({ ...all, [username]: { state: "failed" } }));
      showError(error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Share" name="Share this spark">
      <SparkLine spark={post} className="mb-4.5" />
      <Button variant="secondary" size="lg" className="w-full" onClick={copyLink}>
        {copied ? <CheckIcon /> : <LinkIcon />}
        {copied ? "Link copied" : "Copy link"}
      </Button>
      <p aria-live="polite" className="sr-only">
        {copied && "Link copied"}
      </p>
      {signedIn ? (
        <section aria-labelledby="send-to">
          <h3 id="send-to" className="mt-10.5 mb-3 text-link text-soft">
            Send in a message
          </h3>
          <MemberPicker
            label="Find someone to send it to"
            recent={{ members: recent.data?.items.map((conversation) => conversation.with) }}
          >
            {(member) => (
              <Recipient member={member} delivery={deliveries[member.username]} onSend={() => send(member.username)} />
            )}
          </MemberPicker>
        </section>
      ) : (
        <p className="mt-5 text-body text-soft">
          <Link href={signInHref(here)} className="font-bold text-blue">
            Sign in
          </Link>{" "}
          to send it to someone.
        </p>
      )}
    </Dialog>
  );
}

type RecipientProps = { member: UserSummary; delivery: Delivery | undefined; onSend: () => void };

function Recipient({ member, delivery, onSend }: RecipientProps) {
  const endStyle = "flex h-touch shrink-0 items-center gap-1.25 pl-3 text-control";
  return (
    <MemberLine
      member={member}
      note={delivery?.state === "failed" ? <span className="text-like">Not sent.</span> : undefined}
    >
      {delivery?.state === "sent" ? (
        <Link href={`/messages/${delivery.conversationId}`} className={cn(endStyle, "text-soft")}>
          <CheckIcon className="size-4.75" />
          Sent <span className="sr-only">to {member.displayName}. Open the conversation</span>
        </Link>
      ) : delivery?.state === "sending" ? (
        <span role="status" className={cn(endStyle, "text-soft")}>
          Sending…
        </span>
      ) : (
        <button type="button" onClick={onSend} className={cn(endStyle, "text-blue")}>
          {delivery ? "Try again" : "Send"} <span className="sr-only">to {member.displayName}</span>
        </button>
      )}
    </MemberLine>
  );
}
