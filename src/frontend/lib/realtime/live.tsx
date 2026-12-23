"use client";

import type { HubConnection } from "@microsoft/signalr";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { activityVerbs, noticeHref, withoutTitleLabel } from "@/lib/activity";
import { api, refreshSession } from "@/lib/api/client";
import type {
  ActivityNotice,
  Conversation,
  Message,
  MessagesReadEvent,
  PostChange,
  PostTyping,
  Presence,
  TypingEvent,
} from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { addCachedMessage, markCachedMessagesRead, messagePreview } from "@/lib/queries/messages";
import { applyPresence, forgetWhosOnline } from "@/lib/queries/presence";
import { refreshPost, refreshTalk } from "@/lib/queries/refresh-post";
import { applyPostChange } from "@/lib/queries/talk";
import { excerpt } from "@/lib/text";
import { watchList } from "./watch-list";

/** The events the API pushes (IRealtimeClient.cs), by name. */
type LiveEvents = {
  MessageReceived: Message;
  MessagesRead: MessagesReadEvent;
  Typing: TypingEvent;
  PresenceChanged: Presence;
  ActivityReceived: ActivityNotice;
  PostChanged: PostChange;
  PostTyping: PostTyping;
};
type LiveEvent = keyof LiveEvents;
type Handler<E extends LiveEvent> = (payload: LiveEvents[E]) => void;
type AnyHandler = (payload: never) => void;

type Live = {
  status: Status;
  on: <E extends LiveEvent>(event: E, handler: Handler<E>) => () => void;
  /** Tells the other participant the member is typing. Dropped while offline. */
  typing: (conversationId: number) => void;
  /** Tells whoever has a spark on screen that the member is writing under it. */
  typingOnPost: (postId: number) => void;
  /** Follows a spark's likes, comments and typing until the function it returns is called. */
  watchPost: (postId: number) => () => void;
};

const LiveContext = createContext<Live | null>(null);

/** The live connection, or null for guests (there's no provider for them). */
export function useLive(): Live | null {
  return useContext(LiveContext);
}

/**
 * Whether the connection is up. While it's down, lists catch up when it returns.
 * Not in the context: React renders any part of the page still loading again when a context above it changes.
 */
export function useLiveConnected(): boolean {
  const status = useLive()?.status;
  return useSyncExternalStore(
    status?.watch ?? noWatch,
    () => status?.connected() ?? true,
    () => !status,
  );
}

type Status = { connected: () => boolean; set: (next: boolean) => void; watch: (tell: () => void) => () => void };

const noWatch = () => () => {};

function newStatus(): Status {
  let connected = false;
  const watchers = new Set<() => void>();
  return {
    connected: () => connected,
    set(next) {
      connected = next;
      watchers.forEach((tell) => tell());
    },
    watch(tell) {
      watchers.add(tell);
      return () => watchers.delete(tell);
    },
  };
}

const MAX_BACKOFF_MS = 30_000;

/**
 * The member's SignalR connection, through the /hubs rewrite so cookies go
 * along. Listeners live outside the connection and survive reconnects; when
 * it closes (usually an expired token) the session is refreshed and it restarts.
 */
export function LiveProvider({ viewerId, children }: { viewerId: number; children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const [status] = useState(newStatus);
  const handlers = useRef(new Map<LiveEvent, Set<AnyHandler>>());
  const connection = useRef<HubConnection | null>(null);
  const send = useCallback(
    (method: string, about: number | number[]) => {
      if (status.connected()) void connection.current?.send(method, about).catch(() => {});
    },
    [status],
  );
  const [watched] = useState(watchList);

  // The long-lived handlers read these without restarting the connection.
  const here = useRef({ pathname, router });
  useEffect(() => {
    here.current = { pathname, router };
  }, [pathname, router]);

  useEffect(() => {
    const dispatch = <E extends LiveEvent>(event: E, payload: LiveEvents[E]) =>
      handlers.current.get(event)?.forEach((handler) => (handler as Handler<E>)(payload));

    // Messages could have come since the page was rendered, and anything at all after a gap.
    const missable = [queryKeys.inbox, queryKeys.allMessages, queryKeys.unreadMessages];
    const everything = [
      ...missable,
      queryKeys.unreadActivity,
      queryKeys.activity,
      queryKeys.presence,
      queryKeys.openPosts,
      queryKeys.comments,
      queryKeys.people,
    ];
    const catchUp = (after: "opening" | "a gap") => {
      for (const queryKey of after === "opening" ? missable : everything) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const announce = async (message: Message) => {
      const path = `/messages/${message.conversationId}`;
      if (here.current.pathname === path) return;
      const conversation = await queryClient
        .fetchQuery({
          queryKey: queryKeys.conversation(message.conversationId),
          queryFn: () => api<Conversation>(`/conversations/${message.conversationId}`),
          staleTime: 5 * 60_000,
        })
        .catch(() => null);
      toast(conversation?.with.displayName ?? "New message", {
        description: messagePreview(message, 80),
        action: { label: "Open", onClick: () => here.current.router.push(path) },
      });
    };

    /** Fetched here rather than imported, so guests, who have no live connection, never download it. */
    const build = async () => {
      const { HubConnectionBuilder, LogLevel } = await import("@microsoft/signalr");
      const hub = new HubConnectionBuilder()
        .withUrl("/hubs/live")
        .withAutomaticReconnect()
        .configureLogging(LogLevel.None)
        .build();

      hub.on("MessageReceived", (message: Message) => {
        addCachedMessage(queryClient, message);
        void queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
        if (message.senderId !== viewerId) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages });
          void announce(message);
        }
        dispatch("MessageReceived", message);
      });
      hub.on("MessagesRead", (read: MessagesReadEvent) => {
        markCachedMessagesRead(queryClient, read);
        dispatch("MessagesRead", read);
      });
      hub.on("Typing", (typing: TypingEvent) => dispatch("Typing", typing));
      hub.on("PresenceChanged", (presence: Presence) => {
        applyPresence(queryClient, presence);
        dispatch("PresenceChanged", presence);
      });
      hub.on("ActivityReceived", (notice: ActivityNotice) => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadActivity });
        void queryClient.invalidateQueries({ queryKey: queryKeys.activity });
        if (notice.postId === null) void queryClient.invalidateQueries({ queryKey: queryKeys.people });
        else {
          void refreshPost(queryClient, notice.postId);
          if (notice.kind !== "postLike") refreshTalk(queryClient, notice.postId);
        }
        // The activity page shows it arriving; anywhere else gets a toast.
        // One per spark, comment or follower, so a burst of likes updates one toast.
        if (here.current.pathname !== "/activity") {
          const href = noticeHref(notice);
          toast(`${notice.actor.displayName} ${activityVerbs[notice.kind]}`, {
            id: `activity:${href}`,
            description: notice.excerpt === null ? undefined : excerpt(withoutTitleLabel(notice.excerpt), 80),
            icon: <Avatar name={notice.actor.displayName} src={notice.actor.avatarUrl} size={24} />,
            action: { label: "View", onClick: () => here.current.router.push(href) },
          });
        }
        dispatch("ActivityReceived", notice);
      });

      hub.on("PostChanged", (change: PostChange) => {
        applyPostChange(queryClient, change);
        dispatch("PostChanged", change);
      });
      hub.on("PostTyping", (typing: PostTyping) => dispatch("PostTyping", typing));

      hub.onreconnecting(() => status.set(false));
      hub.onreconnected(() => {
        status.set(true);
        watched.connect(send);
        catchUp("a gap");
      });
      hub.onclose(() => {
        status.set(false);
        if (!stopped) void start();
      });
      return hub;
    };

    let stopped = false;
    let attempt = 0;
    let retry: number | undefined;
    let opened = false;
    let hub: HubConnection | undefined;
    const start = async () => {
      try {
        hub ??= await build();
        // Left while it was downloading.
        if (stopped) return;
        connection.current = hub;
        await hub.start();
        status.set(true);
        watched.connect(send);
        catchUp(opened || attempt > 0 ? "a gap" : "opening");
        opened = true;
        attempt = 0;
      } catch {
        if (stopped) return;
        // Over for good (signed out elsewhere, or a password reset), and SessionWatch says so.
        if ((await refreshSession()) === "signed-out") return;
        retry = window.setTimeout(start, Math.min(MAX_BACKOFF_MS, 1000 * 2 ** attempt++));
      }
    };
    void start();

    return () => {
      stopped = true;
      window.clearTimeout(retry);
      connection.current = null;
      void hub?.stop();
    };
  }, [queryClient, send, status, viewerId, watched]);

  useEffect(() => {
    const forget = () => forgetWhosOnline(queryClient);
    const askAgain = () => void queryClient.invalidateQueries({ queryKey: queryKeys.presence });
    window.addEventListener("offline", forget);
    window.addEventListener("online", askAgain);
    return () => {
      window.removeEventListener("offline", forget);
      window.removeEventListener("online", askAgain);
    };
  }, [queryClient]);

  const on = useCallback(<E extends LiveEvent>(event: E, handler: Handler<E>) => {
    const listeners = handlers.current.get(event) ?? new Set<AnyHandler>();
    listeners.add(handler as AnyHandler);
    handlers.current.set(event, listeners);
    return () => {
      listeners.delete(handler as AnyHandler);
    };
  }, []);

  const live = useMemo(
    () => ({
      status,
      on,
      typing: (conversationId: number) => send("Typing", conversationId),
      typingOnPost: (postId: number) => send("TypingOnPost", postId),
      watchPost: watched.watch,
    }),
    [status, on, send, watched],
  );
  return <LiveContext value={live}>{children}</LiveContext>;
}
