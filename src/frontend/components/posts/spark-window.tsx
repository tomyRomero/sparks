"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useSelectedLayoutSegments } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { NotFoundMessage } from "@/components/shell/not-found-message";
import { useDiscard } from "@/components/ui/discard";
import { BackIcon, CloseIcon } from "@/components/ui/icons";
import { LoadError } from "@/components/ui/load-error";
import { veilStyle } from "@/components/ui/window";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { Post } from "@/lib/api/types";
import { growTransition } from "@/lib/grow-transition";
import { kindInfo } from "@/lib/kinds";
import { BeneathProvider, openOver } from "@/lib/page-address";
import { queryKeys } from "@/lib/queries/keys";
import { hasUnsent } from "@/lib/show-error";
import { forgetWordsOn } from "@/lib/unsent-words";
import { useReturnFocus } from "@/lib/use-return-focus";
import { useTitle } from "@/lib/use-title";
import { cn } from "@/lib/utils";
import { OpenSpark, openSparkFrame } from "./open-spark";
import { OpenSparkSkeleton } from "./post-skeletons";
import { isPlain } from "./spark-words";
import { type OpenOptions, OpenSparkContext, type OpenSparkOver } from "./use-open-spark";

type Opened = OpenOptions & { id: number };

/** "/p/12" gives 12. */
const sparkAt = (pathname: string) => Number(/^\/p\/(\d+)$/.exec(pathname)?.[1]) || null;

const thingOf = (id: number, within: ParentNode | null) =>
  within?.querySelector<HTMLElement>(`[data-thing="${id}"]`) ?? null;

/** While it's open, the address is the spark's own. Reloading or sharing it opens the spark's page. */
export function SparkWindowProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  // The spark's own page has the same address; only its layout tells them apart.
  const [group] = useSelectedLayoutSegments();
  const addressed = group === "(spark)" ? null : sparkAt(pathname);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [last, setLast] = useState(addressed);
  if (addressed !== last) {
    setLast(addressed);
    if (addressed !== (opened?.id ?? null)) setOpened(addressed === null ? null : { id: addressed });
  }
  const frame = useRef<HTMLDivElement>(null);

  const open = useCallback<OpenSparkOver>(
    (post, options) => {
      const address = `/p/${post.id}${options?.toTalk ? "#comments" : ""}`;
      // Shows what the page knows at once, and asks for it again.
      if ("likeCount" in post) queryClient.setQueryData(queryKeys.post(post.id), post, { updatedAt: 0 });
      growTransition(
        () => {
          if (sparkAt(window.location.pathname) === post.id) return;
          setOpened({ id: post.id, ...options });
          openOver(address);
        },
        thingOf(post.id, document),
        () => thingOf(post.id, frame.current),
      );
    },
    [queryClient],
  );

  function close() {
    if (!opened) return;
    growTransition(
      () => {
        setOpened(null);
        window.history.back();
      },
      thingOf(opened.id, frame.current),
      () => thingOf(opened.id, document),
    );
  }

  return (
    <OpenSparkContext value={open}>
      <BeneathProvider covered={addressed !== null}>{children}</BeneathProvider>
      <SparkWindow opened={opened} onClose={close} frame={frame} />
    </OpenSparkContext>
  );
}

type SparkWindowProps = {
  opened: Opened | null;
  onClose: () => void;
  frame: React.RefObject<HTMLDivElement | null>;
};

function SparkWindow({ opened, onClose, frame }: SparkWindowProps) {
  const id = opened?.id ?? 0;
  const isUnsent = () => frame.current !== null && hasUnsent(frame.current);
  const { leave, question } = useDiscard(() => {
    if (isUnsent()) forgetWordsOn(id);
    onClose();
  });
  const returnFocus = useReturnFocus(opened !== null);
  const {
    data: post,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.post(id),
    queryFn: () => api<Post>(`/posts/${id}`),
    enabled: opened !== null,
  });
  const name = post && `${kindInfo(post.kind).label} by ${post.author.displayName}`;
  useTitle(opened && name);

  return (
    <DialogPrimitive.Root open={opened !== null} onOpenChange={() => leave(isUnsent())}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={veilStyle} />
        <DialogPrimitive.Content
          ref={frame}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const buttons = frame.current?.querySelectorAll<HTMLElement>("[data-leave]") ?? [];
            Array.from(buttons)
              .find((button) => button.offsetWidth > 0)
              ?.focus({ preventScroll: true });
            if (opened?.toTalk) frame.current?.querySelector("#comments")?.scrollIntoView();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          // Esc closes an open field before the window.
          onEscapeKeyDown={(event) => within(event, "[data-closes]") && event.preventDefault()}
          onInteractOutside={(event) => within(event, "[data-sonner-toaster]") && event.preventDefault()}
          style={{ "--tall": "min(790px, 100dvh - 72px)" } as React.CSSProperties}
          className={cn(
            openSparkFrame,
            "fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-wall [--side:1rem] md:m-auto md:rounded-window md:window md:shadow-window md:[--side:1.625rem]",
            post && isPlain(post)
              ? "md:h-fit md:max-h-(--tall) md:w-160"
              : "md:h-(--tall) md:w-column min-[55rem]:w-[min(1180px,100vw-80px)]",
          )}
        >
          <DialogPrimitive.Title className="sr-only">{name ?? "Spark"}</DialogPrimitive.Title>
          {opened && post ? (
            <OpenSpark
              key={post.id}
              post={post}
              startEditing={opened.editing}
              onDeleted={onClose}
              back={<LeaveButton name="Back" icon={BackIcon} className="-ml-3.5 md:hidden" />}
              close={<LeaveButton name="Close" icon={CloseIcon} className="-mr-3 max-md:hidden" />}
            />
          ) : (
            <>
              <div className="flex h-15.5 shrink-0 items-center px-(--side) md:h-21">
                <LeaveButton name="Back" icon={BackIcon} className="-ml-3.5 md:hidden" />
                <LeaveButton name="Close" icon={CloseIcon} className="-mr-3 ml-auto max-md:hidden" />
              </div>
              {!error ? (
                <OpenSparkSkeleton />
              ) : error instanceof ApiError && error.status === 404 ? (
                <NotFoundMessage className="md:px-(--side)" />
              ) : (
                <LoadError title="This spark didn’t load." retry={refetch} className="md:px-(--side)" />
              )}
            </>
          )}
          {question}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function LeaveButton({ name, icon: Icon, className }: { name: string; icon: typeof BackIcon; className: string }) {
  return (
    <DialogPrimitive.Close
      data-leave
      aria-label={name}
      className={cn("grid size-control shrink-0 place-items-center rounded-full", className)}
    >
      <Icon />
    </DialogPrimitive.Close>
  );
}

const within = (event: Event, selector: string) =>
  event.target instanceof Element && event.target.closest(selector) !== null;
