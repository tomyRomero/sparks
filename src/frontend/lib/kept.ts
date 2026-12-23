/** What this browser keeps under names that start alike; nothing where storage is blocked. */
export function keptUnder(prefix: string): string[] {
  try {
    return Object.keys(window.localStorage).filter((key) => key.startsWith(prefix));
  } catch {
    return [];
  }
}

export function forgetKept(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing was kept, then.
  }
}

/** Calls back with what another tab changed: the key, and what's kept there now. Returns how to stop. */
export function onKeptElsewhere(tell: (key: string, value: string | null) => void): () => void {
  const listen = ({ key, newValue }: StorageEvent) => {
    if (key !== null) tell(key, newValue);
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
}
