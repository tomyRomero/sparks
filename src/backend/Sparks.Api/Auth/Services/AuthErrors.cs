using Sparks.Api.Common.Errors;

namespace Sparks.Api.Auth.Services;

internal static class AuthErrors
{
    public static ApiException UsernameTaken() =>
        ApiException.Conflict("USERNAME_TAKEN", "That username is taken.");

    public static ApiException EmailTaken() =>
        ApiException.Conflict("EMAIL_TAKEN", "An account with that email already exists.");

    public static ApiException InvalidCredentials() =>
        ApiException.Unauthorized("INVALID_CREDENTIALS", "Email, username or password is incorrect.");

    /// <summary>Not a 401, which would say the session has ended.</summary>
    public static ApiException WrongPassword() =>
        ApiException.BadRequest("WRONG_PASSWORD", "That’s not your current password.");

    public static ApiException AccountLocked(TimeSpan retryAfter) =>
        new(
            StatusCodes.Status423Locked,
            "ACCOUNT_LOCKED",
            "Too many wrong passwords. Try again later or reset your password.")
        {
            RetryAfter = retryAfter,
        };

    public static ApiException NoDemo() =>
        ApiException.NotFound("NO_DEMO", "There’s no demo to try here.");

    public static ApiException NotSignedIn() =>
        ApiException.Unauthorized("NOT_SIGNED_IN", "You’re not signed in.");

    public static ApiException SessionExpired() =>
        ApiException.Unauthorized("SESSION_EXPIRED", "Your session has ended. Sign in again.");

    public static ApiException InvalidResetLink() =>
        ApiException.BadRequest("INVALID_RESET_LINK", "This reset link is invalid or has expired. Request a new one.");
}
