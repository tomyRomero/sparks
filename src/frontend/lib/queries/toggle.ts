import { showError } from "@/lib/show-error";

/** What each switch the API hasn't settled yet was last set to. */
const underway = new Map<string, { wanted: boolean }>();

export function isUnderway(key: string): boolean {
  return underway.has(key);
}

type Toggle<Answer> = {
  /** "post 7 like" */
  key: string;
  on: boolean;
  send: (on: boolean) => Promise<Answer>;
  /** Called at once, then again with the API's answer or to undo it. */
  show: (on: boolean, answer?: Answer) => void;
  holdReads: () => () => void;
};

/** Shows a change at once and sends one request at a time, so quick presses can't arrive out of order. */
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
    show(settled, answer);
    readAgain();
  }
}
