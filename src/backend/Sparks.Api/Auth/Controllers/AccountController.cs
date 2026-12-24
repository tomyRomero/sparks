using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sparks.Api.Auth.Models;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Security;

namespace Sparks.Api.Auth.Controllers;

[ApiController]
[Route("api/v1/users/me")]
public sealed class AccountController(AccountService account, AuthCookies cookies) : ControllerBase
{
    [HttpPut("password")]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        await account.ChangePasswordAsync(
            User.GetUserId(), User.GetSessionId(), request, ClientInfo.From(HttpContext), ct);
        return NoContent();
    }

    [HttpGet("sessions")]
    public Task<List<SessionResponse>> GetSessions(CancellationToken ct) =>
        account.GetSessionsAsync(User.GetUserId(), User.GetSessionId(), ct);

    /// <summary>One that has ended, or isn't theirs, changes nothing.</summary>
    [HttpDelete("sessions/{id:long}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> EndSession(long id, CancellationToken ct)
    {
        await account.EndSessionAsync(User.GetUserId(), id, ct);
        return NoContent();
    }

    /// <summary>All but the one asking.</summary>
    [HttpDelete("sessions")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> EndOtherSessions(CancellationToken ct)
    {
        await account.EndOtherSessionsAsync(User.GetUserId(), User.GetSessionId(), ct);
        return NoContent();
    }

    /// <summary>A POST, since a DELETE that carries a password can lose it on the way.</summary>
    [HttpPost("delete")]
    [EnableRateLimiting(RateLimitPolicies.Login)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(DeleteAccountRequest request, CancellationToken ct)
    {
        await account.DeleteAsync(User.GetUserId(), request.Password, ClientInfo.From(HttpContext), ct);
        cookies.Delete(Response);
        return NoContent();
    }
}
