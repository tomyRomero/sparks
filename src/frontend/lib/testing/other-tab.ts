/** The browser tells every tab but the one that made the change. */
export function inAnotherTab(key: string, value: object | null) {
  const newValue = value && JSON.stringify(value);
  if (newValue === null) localStorage.removeItem(key);
  else localStorage.setItem(key, newValue);
  window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
}
