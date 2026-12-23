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

describe("an open spark's thing", () => {
  it("opens its picture whole once a tap can't be the first of two", () => {
    show(photo);
    tap();
    expect(viewer()).toBeNull();
    wait(300);
    expect(viewer()).not.toBeNull();
    expect(liked).toBe(0);
  });

  it("likes the spark on a double tap, and leaves the picture where it is", () => {
    show(photo);
    tap();
    wait(120);
    tap();
    wait(1000);
    expect(liked).toBe(1);
    expect(viewer()).toBeNull();
  });

  it("opens its picture at once from the keyboard", () => {
    show(photo);
    fireEvent.click(screen.getByRole("button"), { detail: 0 });
    expect(viewer()).not.toBeNull();
  });

  it("turns a joke over and back, and says the other side", () => {
    show(samplePost({ kind: "joke", body: "I asked for something strong.\n\nShe handed me the Wi-Fi password." }));
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("status").textContent).toBe("She handed me the Wi-Fi password.");
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("has nothing to press when there's nothing more to see", () => {
    show(samplePost({ kind: "aphorism" }));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
