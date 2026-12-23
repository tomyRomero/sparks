"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useSelectedLayoutSegments } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { NothingHere } from "@/components/shell/nothing-here";
import { useDiscard } from "@/components/ui/discard";
import { BackIcon, CloseIcon } from "@/components/ui/icons";
import { LoadError } from "@/components/ui/load-error";
import { veilStyle } from "@/components/ui/window";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { Post } from "@/lib/api/types";
import { grow } from "@/lib/grow";
import { kindInfo } from "@/lib/kinds";
import { BeneathProvider } from "@/lib/page-address";
import { queryKeys } from "@/lib/queries/keys";
import { hasUnsent } from "@/lib/show-error";
import { useReturnFocus } from "@/lib/use-return-focus";
import { cn } from "@/lib/utils";
import { OpenSpark, openSparkFrame } from "./open-spark";
import { OpenSparkSkeleton } from "./post-skeletons";
import { isPlain } from "./spark-words";
import { type OpenOptions, OpenSparkContext, type OpenSparkOver } from "./use-open-spark";

type Opened = OpenOptions & { id: number };

/** The spark an address belongs to: "/p/12". */
const sparkAt = (pathname: string) => Number(/^\/p\/(\d+)$/.exec(pathname)?.[1]) || null;

const thingOf = (id: number, within: ParentNode | null) =>
  within?.querySelector<HTMLElement>(`[data-thing="${id}"]`) ?? null;

/**
 * Opens sparks in a window, over the page they were on, which keeps its
 * place. The address becomes the spark's, so a reload or a shared link is its
 * own page and Back closes the window.
 */
export function SparkWindowProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  // The spark's own page has the same address, but its layout is the one on screen.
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
      // What the page knows about it shows at once, and is asked for again.
      queryClient.setQueryData(queryKeys.post(post.id), post, { updatedAt: 0 });
      grow(
        () => {
          // Pressed twice.
          if (sparkAt(window.location.pathname) === post.id) return;
          setOpened({ id: post.id, ...options });
          const beneath = window.location.pathname + window.location.search;
          window.history.pushState({ beneath }, "", address);
        },
        thingOf(post.id, document),
        () => thingOf(post.id, frame.current),
      );
    },
    [queryClient],
  );

  function close() {
    if (!opened) return;
    grow(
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
      <BeneathProvider value={addressed === null ? null : (window.history.state?.beneath ?? "/")}>
        {children}
      </BeneathProvider>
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
  const { leave, question } = useDiscard(onClose);
  const returnFocus = useReturnFocus(opened !== null);
  const id = opened?.id ?? 0;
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
    <DialogPrimitive.Root
      open={opened !== null}
      onOpenChange={() => leave(frame.current !== null && hasUnsent(frame.current))}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={veilStyle} />
        <DialogPrimitive.Content
          ref={frame}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const ways = frame.current?.querySelectorAll<HTMLElement>("[data-way-out]") ?? [];
            Array.from(ways)
              .find((way) => way.offsetWidth > 0)
              ?.focus({ preventScroll: true });
            if (opened?.toTalk) frame.current?.querySelector("#comments")?.scrollIntoView();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          // A field that was opened to write in closes itself.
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
              back={<WayOut name="Back" icon={BackIcon} className="-ml-3.5 md:hidden" />}
              close={<WayOut name="Close" icon={CloseIcon} className="-mr-3 max-md:hidden" />}
            />
          ) : (
            <>
              <div className="flex h-15.5 shrink-0 items-center px-(--side) md:h-21">
                <WayOut name="Back" icon={BackIcon} className="-ml-3.5 md:hidden" />
                <WayOut name="Close" icon={CloseIcon} className="-mr-3 ml-auto max-md:hidden" />
              </div>
              {!error ? (
                <OpenSparkSkeleton />
              ) : error instanceof ApiError && error.status === 404 ? (
                <NothingHere className="md:px-(--side)" />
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

function WayOut({ name, icon: Icon, className }: { name: string; icon: typeof BackIcon; className: string }) {
  return (
    <DialogPrimitive.Close
      data-way-out
      aria-label={name}
      className={cn("grid size-control shrink-0 place-items-center rounded-full", className)}
    >
      <Icon />
    </DialogPrimitive.Close>
  );
}

const within = (event: Event, selector: string) =>
  event.target instanceof Element && event.target.closest(selector) !== null;

/** Names the tab while something is open over the page. */
function useTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = `${title} · Sparks`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
