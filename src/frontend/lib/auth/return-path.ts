/** Stands in for this site, whose own address the check doesn't need. */
const site = "https://sparks.invalid";

/** The path to go back to after signing in, or home for anything that would leave this site. */
export function safeReturnPath(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return "/";
  const url = URL.parse(next, site);
  if (url?.origin !== site) return "/";
  const path = url.pathname + url.search + url.hash;
  // "/.//evil.example" stays on the site as an address but not as a path.
  return path.startsWith("//") ? "/" : path;
}
