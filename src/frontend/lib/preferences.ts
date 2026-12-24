export const THEME_COOKIE = "sparks_theme";

export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

export function toTheme(value: string | undefined): Theme {
  return themes.find((theme) => theme === value) ?? "system";
}

/** --wall in globals.css. */
const barColors = { light: "#ffffff", dark: "#0f1115" };

/** `scheme` is the system's, which only counts when the theme is "system". */
export function barColor(theme: Theme, scheme: "light" | "dark"): string {
  return barColors[theme === "system" ? scheme : theme];
}

/** Kept in a cookie for a year. The server needs it for the first paint. */
export function savePreference(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}
