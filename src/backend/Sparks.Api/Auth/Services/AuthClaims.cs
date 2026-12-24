using System.Globalization;
using System.Security.Claims;

namespace Sparks.Api.Auth.Services;

public static class AuthClaims
{
    public const string UserId = "sub";
    public const string SessionId = "sid";
    public const string Username = "username";

    /// <summary>Only for an authenticated request.</summary>
    public static long GetUserId(this ClaimsPrincipal principal) =>
        principal.FindUserId() ?? throw new InvalidOperationException("The request is not authenticated.");

    /// <summary>Only for an authenticated request.</summary>
    public static long GetSessionId(this ClaimsPrincipal principal) =>
        long.Parse(principal.FindFirstValue(SessionId)!, CultureInfo.InvariantCulture);

    public static long? FindUserId(this ClaimsPrincipal principal) =>
        principal.FindFirstValue(UserId) is { } value
            ? long.Parse(value, CultureInfo.InvariantCulture)
            : null;
}
