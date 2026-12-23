import { useSyncExternalStore } from "react";

type Handler = (payload: unknown) => void;

/** A live connection a test speaks through: mock `useLive` and `useLiveConnected` with it. */
export function fakeLive() {
  const handlers = new Map<string, Set<Handler>>();
  const watchers = new Set<() => void>();
  let connected = true;
  const watch = (tell: () => void) => {
    watchers.add(tell);
    return () => watchers.delete(tell);
  };
  return {
    live: {
      on(event: string, handler: Handler) {
        const listeners = handlers.get(event) ?? new Set();
        handlers.set(event, listeners.add(handler));
        return () => listeners.delete(handler);
      },
      typing() {},
      typingOnPost() {},
      watchPost: () => () => {},
    },
    /** Something the API pushes. */
    say(event: string, payload: unknown) {
      handlers.get(event)?.forEach((handler) => handler(payload));
    },
    /** The connection comes or goes. */
    connect(next: boolean) {
      connected = next;
      watchers.forEach((tell) => tell());
    },
    useConnected: () => useSyncExternalStore(watch, () => connected),
  };
}
