// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Post } from "@/lib/api/types";
import { samplePost } from "@/lib/testing/samples";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { OpenThing } from "./open-thing";

const photo = samplePost({ kind: "photography", imageUrl: "/files/lake.webp" });

let liked: number;

beforeEach(() => {
  liked = 0;
  stubBrowser();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const show = (post: Post) => render(<OpenThing post={post} onDoubleTap={() => liked++} />);
const tap = () => fireEvent.click(screen.getByRole("button", { name: /View the whole picture/ }), { detail: 1 });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const viewer = () => screen.queryByRole("dialog");

describe("the picture on an open spark", () => {
  it("is described in its author's words", () => {
    show({ ...photo, imageDescription: "A lake with no wind on it" });
    expect(screen.getByRole("img", { name: "A lake with no wind on it" })).toBeTruthy();
    cleanup();
    show(photo);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("opens whole after a single tap", () => {
    show(photo);
    tap();
    expect(viewer()).toBeNull();
    wait(300);
    expect(viewer()).not.toBeNull();
    expect(liked).toBe(0);
  });

  it("likes the spark on a double tap, without opening", () => {
    show(photo);
    tap();
    wait(120);
    tap();
    wait(1000);
    expect(liked).toBe(1);
    expect(viewer()).toBeNull();
  });

  it("opens at once from the keyboard", () => {
    show(photo);
    fireEvent.click(screen.getByRole("button"), { detail: 0 });
    expect(viewer()).not.toBeNull();
  });
});
