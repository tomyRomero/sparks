type Send = (method: "WatchPosts" | "UnwatchPosts", postIds: number[]) => void;

/** The most the API takes in one call (RealtimeHub.MaxPostsPerCall). */
const PER_CALL = 50;

/**
 * Which sparks the API should send news of. One can be on screen twice (open
 * over the feed), and scrolling brings many at once, so they're counted and
 * told together.
 */
export function watchList() {
  let send: Send = () => {};
  const showing = new Map<number, number>();
  let told = new Set<number>();
  let telling = false;

  function tell() {
    telling = false;
    const now = new Set(showing.keys());
    sendAll(
      "WatchPosts",
      [...now].filter((id) => !told.has(id)),
    );
    sendAll(
      "UnwatchPosts",
      [...told].filter((id) => !now.has(id)),
    );
    told = now;
  }

  function sendAll(method: Parameters<Send>[0], ids: number[]) {
    for (let at = 0; at < ids.length; at += PER_CALL) send(method, ids.slice(at, at + PER_CALL));
  }

  function tellSoon() {
    if (telling) return;
    telling = true;
    queueMicrotask(tell);
  }

  function count(postId: number, by: 1 | -1) {
    const left = (showing.get(postId) ?? 0) + by;
    if (left > 0) showing.set(postId, left);
    else showing.delete(postId);
    tellSoon();
  }

  return {
    watch(postId: number) {
      count(postId, 1);
      return () => count(postId, -1);
    },
    /** A new connection knows of none of them, and is told all. */
    connect(next: Send) {
      send = next;
      told = new Set();
      tellSoon();
    },
  };
}
