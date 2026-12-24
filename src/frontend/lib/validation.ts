import { limits } from "./limits";

// Client-side copies of the API's input rules, for feedback while typing.
// Each returns a message to show, or undefined. The API still validates.

/** Letters, digits and underscores, 3 to 30 of them (InputLimits.UsernamePattern). */
export function usernameProblem(value: string): string | undefined {
  if (value === "") return "Choose a username.";
  if (/[^A-Za-z0-9_]/.test(value)) return "Use only letters, digits and underscores.";
  if (value.length < limits.usernameMin) return `Use at least ${limits.usernameMin} characters.`;
  if (value.length > limits.usernameMax) return `Use ${limits.usernameMax} characters or fewer.`;
  return undefined;
}

/** Stricter than the API: no dot after the @ is almost always a typo. */
export function emailProblem(value: string): string | undefined {
  const email = value.trim();
  if (email === "") return "Enter your email.";
  if (email.length > limits.emailMax) return `Use ${limits.emailMax} characters or fewer.`;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter an email like name@example.com.";
  return undefined;
}

export function displayNameProblem(value: string): string | undefined {
  const name = value.trim();
  if (name === "") return "Enter your name.";
  if (name.length > limits.displayNameMax) return `Use ${limits.displayNameMax} characters or fewer.`;
  return undefined;
}

/** A value's length in UTF-8 bytes, which is what BCrypt counts. */
export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function passwordProblem(value: string): string | undefined {
  if (value === "") return "Enter a password.";
  if (value.length < limits.passwordMin) return `Use at least ${limits.passwordMin} characters.`;
  if (utf8Length(value) > limits.passwordMaxBytes)
    return `That’s too long. Use up to ${limits.passwordMaxBytes} letters and digits, or fewer with accents or emoji.`;
  return undefined;
}

export function requiredProblem(message: string) {
  return (value: string) => (value.trim() === "" ? message : undefined);
}
