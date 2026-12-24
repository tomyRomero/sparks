import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api/problem";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";

const SESSION_TOAST = "session-ended";

/** Stays longer than good news, since it takes reading. */
export function showFailure(message: string) {
  toast.error(message, { duration: 8000 });
}

/** An ended session is one message, however many requests fail. */
export function showError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    showSessionEnded();
  } else {
    showFailure(errorMessage(error));
  }
}

/** Signs in with a full page load, which clears whatever the ended session left. */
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
  // What's written inside `data-kept` is there when they come back.
  if (written.some((field) => !field.closest("[data-kept]"))) return "Copy what you wrote, then sign in again.";
  return written.length > 0 ? "What you wrote is kept. Sign in again to carry on." : "Sign in again to carry on.";
}

/** A field with unsent words marks itself with `data-unsent`. A form that's busy is already sending them. */
export const hasUnsent = (within: ParentNode) =>
  within.querySelector('form:not([aria-busy="true"]) [data-unsent]') !== null;

export const isWriting = () => document.querySelector("[data-unsent]") !== null;

export function clearSessionEnded() {
  toast.dismiss(SESSION_TOAST);
}
