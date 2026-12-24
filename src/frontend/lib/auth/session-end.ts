let listener: (() => void) | null = null;

/** Calls back once, when the API says the session is over. Returns how to stop. */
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

/** Call it when signing out, which shouldn't be reported as a lost session. Returns how to undo it. */
export function expectSessionEnd(): () => void {
  const tell = listener;
  listener = null;
  return () => {
    listener ??= tell;
  };
}
