// In this order, since most browsers also name the ones they're built on.
const browsers: [RegExp, string][] = [
  [/Edg/, "Edge"],
  [/OPR/, "Opera"],
  [/SamsungBrowser/, "Samsung Internet"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari/, "Safari"],
];
const systems: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/CrOS/, "Chromebook"],
  [/Windows/, "Windows"],
  [/Macintosh/, "Mac"],
  [/Linux/, "Linux"],
];

/** "Safari on iPhone", from what the browser said of itself at sign-in. */
export function deviceName(userAgent: string | null): string | undefined {
  const named = [browsers, systems].map((list) => list.find(([sign]) => sign.test(userAgent ?? ""))?.[1]);
  return named.filter(Boolean).join(" on ") || undefined;
}

export const isHandheld = (userAgent: string | null) => /iPhone|iPad|Android/.test(userAgent ?? "");
