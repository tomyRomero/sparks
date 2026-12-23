let listener: (() => void) | null = null;

/** Calls back once if the API says the member's session is over. Returns a function that stops listening. */
export function onSessionEnd(tell: () => void): () => void {
  listener = tell;
  return () => {
    if (listener === tell) listener = null;
  };
}

export function sessionEnded() {
  const tell = listener;
  listener = null;
  tell?.();
}

/** The member is signing out, so there's nothing to tell them. */
export function expectSessionEnd() {
  listener = null;
}
