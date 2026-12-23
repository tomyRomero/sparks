import "server-only";

import { apiUrl } from "@/lib/api/config";

/** Whether a visitor can try the demo here. The same for everyone, so it's kept for a minute. */
export async function hasDemo(): Promise<boolean> {
  try {
    const response = await fetch(`${apiUrl}/api/v1/auth/demo`, { next: { revalidate: 60 } });
    return response.ok && ((await response.json()) as { available: boolean }).available;
  } catch {
    return false;
  }
}
