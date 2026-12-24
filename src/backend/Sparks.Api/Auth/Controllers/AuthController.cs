using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Constants;
using Sparks.Api.Common.Errors;
using Sparks.Api.Common.Security;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Auth.Controllers;

/// <summary>Tokens travel only in HttpOnly cookies, never in a response body.</summary>
[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(
    AuthService auth, PasswordResetService passwordResets, AuthCookies cookies, DemoAccount demo) : ControllerBase
{
    [HttpPost("signup")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Signup)]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status201Created)]
    public async Task<IActionResult> SignUp(SignupRequest request, CancellationToken ct)
    {
        var user = SignIn(await auth.SignUpAsync(request, ClientInfo.From(HttpContext), ct));
        return StatusCode(StatusCodes.Status201Created, user);
    }

    /// <summary>Reveals nothing new, as profiles are public.</summary>
    [HttpGet("username-available")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Passive)]
    [ProducesResponseType<UsernameAvailabilityResponse>(StatusCodes.Status200OK)]
    public async Task<UsernameAvailabilityResponse> UsernameAvailable(
        // The name is for errors, which are reported under "username" like every other field.
        [FromQuery(Name = "username"), Required]
        [RegularExpression(InputLimits.UsernamePattern, ErrorMessage = InputLimits.UsernamePatternMessage)]
        string username,
        CancellationToken ct) =>
        new(username, await auth.IsUsernameFreeAsync(username, ct));

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    public async Task<CurrentUserResponse> Login(LoginRequest request, CancellationToken ct) =>
        SignIn(await auth.SignInAsync(request, ClientInfo.From(HttpContext), ct));

    [HttpGet("demo")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Passive)]
    [ProducesResponseType<DemoResponse>(StatusCodes.Status200OK)]
    public async Task<DemoResponse> Demo(CancellationToken ct) => new(await auth.HasDemoAsync(ct));

    [HttpPost("demo")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    public async Task<CurrentUserResponse> TryDemo(CancellationToken ct) =>
        SignIn(await auth.SignInToDemoAsync(ClientInfo.From(HttpContext), ct));

    [HttpPost("refresh")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Passive)]
    public async Task<CurrentUserResponse> Refresh(CancellationToken ct)
    {
        if (Request.Cookies[AuthCookies.RefreshToken] is not { Length: > 0 } refreshToken)
        {
            throw AuthErrors.NotSignedIn();
        }

        try
        {
            return SignIn(await auth.RefreshAsync(refreshToken, ct));
        }
        catch (ApiException)
        {
            // Deletes the cookies when the response starts. The exception handler clears any header set before that.
            Response.OnStarting(() =>
            {
                cookies.Delete(Response);
                return Task.CompletedTask;
            });
            throw;
        }
    }

    [HttpPost("logout")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Passive)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        if (Request.Cookies[AuthCookies.RefreshToken] is { Length: > 0 } refreshToken)
        {
            await auth.SignOutAsync(refreshToken, ct);
        }

        cookies.Delete(Response);
        return NoContent();
    }

    /// <summary>Always 202, whether or not the address has an account.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    [ProducesResponseType(StatusCodes.Status202Accepted)]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request, CancellationToken ct)
    {
        await passwordResets.RequestResetAsync(request.Email, ct);
        return Accepted();
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        await passwordResets.ResetPasswordAsync(request.Token, request.Password, ct);
        cookies.Delete(Response);
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<CurrentUserResponse> Me(CancellationToken ct) =>
        Describe(await auth.FindAccountAsync(User.GetUserId(), ct) ?? throw AuthErrors.NotSignedIn());

    private CurrentUserResponse SignIn(SignedIn signedIn)
    {
        cookies.Write(Response, signedIn);
        return Describe(signedIn.User);
    }

    private CurrentUserResponse Describe(UserEntity user) => CurrentUserResponse.From(user, demo.Is(user));
}
