import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";

const SESSION_TOAST = "session-ended";

/** Longer than good news stays: what went wrong takes reading, and may need doing again. */
export function showFailure(message: string) {
  toast.error(message, { duration: 8000 });
}

/** Says why something the member did failed. An ended session is one message, however many things it stops. */
export function showError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    showSessionEnded();
  } else {
    showFailure(errorMessage(error));
  }
}

/** Stays until they sign in or dismiss it. A full page load, so nothing of the ended session is left behind. */
export function showSessionEnded() {
  const href = signInHref(here());
  toast("You’ve been signed out", {
    id: SESSION_TOAST,
    duration: Infinity,
    description: whatToDo(),
    action: { label: "Sign in", onClick: () => window.location.assign(href) },
  });
}

function whatToDo() {
  const written = Array.from(document.querySelectorAll("[data-unsent]"));
  // What's written inside `data-kept` is there again once they're back.
  if (written.some((field) => !field.closest("[data-kept]"))) return "Copy what you wrote, then sign in again.";
  return written.length > 0 ? "What you wrote is kept. Sign in again to carry on." : "Sign in again to carry on.";
}

/**
 * Whether something in here was written and not sent or saved. A field says
 * so itself, with `data-unsent`; what its form is sending is on its way.
 */
export const hasUnsent = (within: ParentNode) =>
  within.querySelector('form:not([aria-busy="true"]) [data-unsent]') !== null;

/** Whether leaving the page would lose something, or cut off something being sent. */
export const isWriting = () => document.querySelector("[data-unsent]") !== null;

export function clearSessionEnded() {
  toast.dismiss(SESSION_TOAST);
}
