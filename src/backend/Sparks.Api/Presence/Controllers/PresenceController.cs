using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Sparks.Api.Auth.Services;
using Sparks.Api.Presence.Models;
using Sparks.Api.Presence.Services;

namespace Sparks.Api.Presence.Controllers;

[ApiController]
[Route("api/v1/presence")]
public sealed class PresenceController(PresenceService presence) : ControllerBase
{
    private const int MaxIds = 100;

    [HttpGet]
    public Task<IReadOnlyList<PresenceResponse>> Get(
        [FromQuery(Name = "ids"), Required, MinLength(1, ErrorMessage = "Ask about at least one member."),
         MaxLength(MaxIds, ErrorMessage = "Ask about at most 100 members at a time.")]
        long[] ids,
        CancellationToken ct) =>
        presence.GetAsync(ids, ct);

    [HttpGet("around")]
    public Task<IReadOnlyList<MemberPresenceResponse>> GetAround(
        [FromQuery(Name = "limit"), Range(1, 20)] int limit = 5,
        CancellationToken ct = default) =>
        presence.GetAroundAsync(User.GetUserId(), limit, ct);
}
