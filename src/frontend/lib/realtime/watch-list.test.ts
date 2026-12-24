import { describe, expect, it, vi } from "vitest";
import { watchList } from "./watch-list";

const settled = () => Promise.resolve();

describe("watchList", () => {
  it("tells the API once about everything that came on screen together", async () => {
    const send = vi.fn();
    const watched = watchList();
    watched.connect(send);

    watched.watch(1);
    watched.watch(2);
    await settled();

    expect(send.mock.calls).toEqual([["WatchPosts", [1, 2]]]);
  });

  it("keeps a spark while anything still shows it", async () => {
    const send = vi.fn();
    const watched = watchList();
    watched.connect(send);
    const inFeed = watched.watch(7);
    const open = watched.watch(7);
    await settled();
    send.mockClear();

    open();
    await settled();
    expect(send).not.toHaveBeenCalled();

    inFeed();
    await settled();
    expect(send.mock.calls).toEqual([["UnwatchPosts", [7]]]);
  });

  it("starts over with a new connection, in calls the API takes", async () => {
    const send = vi.fn();
    const watched = watchList();
    watched.connect(send);
    for (let id = 1; id <= 60; id++) watched.watch(id);
    await settled();
    send.mockClear();

    watched.connect(send);
    await settled();

    expect(send.mock.calls.map(([method, ids]) => [method, ids.length])).toEqual([
      ["WatchPosts", 50],
      ["WatchPosts", 10],
    ]);
  });
});
