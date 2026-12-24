/** Stands in for this site's own address, which the check doesn't need. */
const site = "https://sparks.invalid";

/** The path to return to after signing in, or home for anything that leaves this site. */
export function safeReturnPath(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return "/";
  const url = URL.parse(next, site);
  if (url?.origin !== site) return "/";
  const path = url.pathname + url.search + url.hash;
  // "/.//evil.example" stays on the site as an address but not as a path.
  return path.startsWith("//") ? "/" : path;
}

function withWayBack(page: "/sign-in" | "/sign-up", next: string) {
  return next === "/" ? page : `${page}?next=${encodeURIComponent(next)}`;
}

export const signInHref = (next: string) => withWayBack("/sign-in", next);

export const signUpHref = (next: string) => withWayBack("/sign-up", next);
