/** The stored keys that start with `prefix`; none where storage is blocked. */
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

/** Calls back when another tab changes what's stored. Returns how to stop. */
export function onKeptElsewhere(tell: (key: string, value: string | null) => void): () => void {
  const listen = ({ key, newValue }: StorageEvent) => {
    if (key !== null) tell(key, newValue);
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
}
