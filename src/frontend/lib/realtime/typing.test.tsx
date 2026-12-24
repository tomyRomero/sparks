// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CommentPreview, Post } from "@/lib/api/types";
import { mira, samplePost, theo } from "@/lib/testing/samples";
import { useTheirTyping } from "./chat";
import { useSignalTyping, useTypingOnPost } from "./post";

const live = vi.hoisted(() => {
  const handlers = new Map<string, (payload: unknown) => void>();
  return {
    handlers,
    on: (event: string, handler: (payload: unknown) => void) => {
      handlers.set(event, handler);
      return () => handlers.delete(event);
    },
    typingOnPost: vi.fn(),
  };
});
vi.mock("./live", () => ({ useLive: () => live }));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

const push = (event: string, payload: object) => act(() => live.handlers.get(event)?.(payload));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("typing under a spark", () => {
  const comment = (id: number, author = theo): CommentPreview => ({ id, author, body: "Mine only keeps receipts." });

  function watch(...lastComments: CommentPreview[]) {
    const { result, rerender } = renderHook((post) => useTypingOnPost(post), {
      initialProps: samplePost({ lastComments }),
    });
    return {
      writer: () => result.current?.username,
      change: (changes: Partial<Post>) => rerender(samplePost({ lastComments, ...changes })),
    };
  }

  it("shows who it is until they've been quiet for a while", () => {
    const { writer } = watch();
    push("PostTyping", { postId: 7, member: theo });
    expect(writer()).toBe("theo_lark");
    wait(4000);
    push("PostTyping", { postId: 7, member: theo });
    wait(4000);
    expect(writer()).toBe("theo_lark");
    wait(1000);
    expect(writer()).toBeUndefined();
  });

  it("stops when their comment arrives", () => {
    const { writer, change } = watch(comment(40));
    push("PostTyping", { postId: 7, member: theo });
    change({ lastComments: [comment(40), comment(41)] });
    expect(writer()).toBeUndefined();
    change({ lastComments: [comment(40), comment(41), comment(42, mira)] });
    expect(writer()).toBeUndefined();
  });

  it("tells the others at most every few seconds", () => {
    const { result } = renderHook(() => useSignalTyping("typingOnPost", 7));
    result.current();
    wait(1000);
    result.current();
    expect(live.typingOnPost.mock.calls).toEqual([[7]]);
    wait(2000);
    result.current();
    expect(live.typingOnPost).toHaveBeenCalledTimes(2);
  });
});

describe("typing in a chat", () => {
  const typing = { conversationId: 4, userId: theo.id };

  it("shows until they've been quiet for a while, or their message is there", () => {
    const { result } = renderHook(() => useTheirTyping(4, theo.id));
    push("Typing", typing);
    expect(result.current).toBe(true);
    wait(5000);
    expect(result.current).toBe(false);

    push("Typing", typing);
    push("MessageReceived", { conversationId: 4, senderId: theo.id });
    expect(result.current).toBe(false);
  });
});
