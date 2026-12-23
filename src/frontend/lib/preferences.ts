export const THEME_COOKIE = "sparks_theme";
export const SIDEBAR_COOKIE = "sparks_sidebar";

export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];

export function toTheme(value: string | undefined): Theme {
  return themes.find((theme) => theme === value) ?? "system";
}

/** The browser bar's colour: the page's own, --canvas in globals.css. */
const barColors = { light: "#f2f5fb", dark: "#070c16" };

/** The bar's colour when the system is on `scheme`, which only a member on "system" goes by. */
export function barColor(theme: Theme, scheme: "light" | "dark"): string {
  return barColors[theme === "system" ? scheme : theme];
}

/** Kept in a cookie for a year, so the server renders the first paint the right way. */
export function savePreference(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}
