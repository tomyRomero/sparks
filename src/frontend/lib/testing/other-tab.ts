/** What another tab does to what this browser keeps. The tab that made a change isn't told of it, only the others. */
export function inAnotherTab(key: string, value: object | null) {
  const newValue = value && JSON.stringify(value);
  if (newValue === null) localStorage.removeItem(key);
  else localStorage.setItem(key, newValue);
  window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
}
