using Microsoft.Extensions.Options;
using Sparks.Api.Common;

namespace Sparks.Api.Auth.Services;

/// <summary>
/// The access token is a cookie too, because the website renders pages on its server. With Strict instead of Lax, a
/// link from another site would open signed out.
/// </summary>
public sealed class AuthCookies(IHostEnvironment environment, IOptions<JwtOptions> jwtOptions)
{
    public const string AccessToken = "sparks_access";
    public const string RefreshToken = "sparks_refresh";

    private readonly JwtOptions _jwt = jwtOptions.Value;

    public void Write(HttpResponse response, SignedIn signedIn)
    {
        response.Cookies.Append(AccessToken, signedIn.AccessToken, Options(_jwt.AccessTokenLifetime));
        if (signedIn.RefreshToken is not null)
        {
            response.Cookies.Append(RefreshToken, signedIn.RefreshToken, Options(_jwt.RefreshTokenLifetime));
        }
    }

    public void Delete(HttpResponse response)
    {
        response.Cookies.Delete(AccessToken, Options(maxAge: null));
        response.Cookies.Delete(RefreshToken, Options(maxAge: null));
    }

    private CookieOptions Options(TimeSpan? maxAge) => new()
    {
        HttpOnly = true,
        Secure = environment.IsRealEnvironment(),
        SameSite = SameSiteMode.Lax,
        Path = "/",
        MaxAge = maxAge,
        IsEssential = true,
    };
}
