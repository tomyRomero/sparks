import { showError } from "@/lib/show-error";

/** What each switch still on its way to the API was last set to, wherever it was pressed. */
const underway = new Map<string, { wanted: boolean }>();

/** When each switch was last settled. */
const settledAt = new Map<string, number>();

/** Whether a switch was pressed and the API hasn't settled it yet, so news of it from elsewhere is already old. */
export function isUnderway(key: string): boolean {
  return underway.has(key);
}

/** Whether a switch moved after a read began (`performance.now()`), so what was read of it is already old. */
export function isOlderThan(readFrom: number, key: string): boolean {
  return isUnderway(key) || (settledAt.get(key) ?? -Infinity) >= readFrom;
}

type Toggle<Answer> = {
  /** Tells one switch from another: "post 7 like". */
  key: string;
  on: boolean;
  send: (on: boolean) => Promise<Answer>;
  /** Writes the state to the cache: at once, then again with the API's answer, or back as it was. */
  show: (on: boolean, answer?: Answer) => void;
  /** Stops the reads this makes old, and returns how to start them again. */
  holdReads: () => () => void;
};

/**
 * Flips something at once and tells the API one request at a time. Presses
 * made while a request is out only change what's sent next, so a quick
 * on-off can't reach the server in the wrong order.
 */
export async function toggle<Answer>({ key, on, send, show, holdReads }: Toggle<Answer>) {
  show(on);
  const earlier = underway.get(key);
  if (earlier) {
    earlier.wanted = on;
    return;
  }

  const current = { wanted: on };
  underway.set(key, current);
  const readAgain = holdReads();
  let settled = !on;
  let answer: Answer | undefined;
  try {
    while (current.wanted !== settled) {
      const next = current.wanted;
      answer = await send(next);
      settled = next;
    }
  } catch (error) {
    showError(error);
  } finally {
    underway.delete(key);
    settledAt.set(key, performance.now());
    show(settled, answer);
    readAgain();
  }
}
