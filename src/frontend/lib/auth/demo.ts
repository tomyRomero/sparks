import "server-only";

import { apiUrl } from "@/lib/api/config";

/** Cached for a minute, since it's the same for everyone. */
export async function hasDemo(): Promise<boolean> {
  try {
    const response = await fetch(`${apiUrl}/api/v1/auth/demo`, { next: { revalidate: 60 } });
    return response.ok && ((await response.json()) as { available: boolean }).available;
  } catch {
    return false;
  }
}
