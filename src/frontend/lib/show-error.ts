import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";

const SESSION_TOAST = "session-ended";

/** Says why something the member did failed. An ended session is one message, however many things it stops. */
export function showError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    showSessionEnded();
  } else {
    toast.error(errorMessage(error));
  }
}

/** Stays until they sign in or dismiss it. A full page load, so nothing of the ended session is left behind. */
export function showSessionEnded() {
  const href = signInHref(here());
  toast("You've been signed out", {
    id: SESSION_TOAST,
    duration: Infinity,
    description: isWriting() ? "Copy what you wrote, then sign in again." : "Sign in again to carry on.",
    action: { label: "Sign in", onClick: () => window.location.assign(href) },
  });
}

/** Whether a box on the page has text in it that leaving would lose. */
export function isWriting() {
  return Array.from(document.querySelectorAll("textarea")).some((box) => box.value.trim() !== "");
}

export function clearSessionEnded() {
  toast.dismiss(SESSION_TOAST);
}
