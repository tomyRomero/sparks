using Microsoft.AspNetCore.SignalR;
using Sparks.Api.Auth.Services;

namespace Sparks.Api.Realtime;

/// <summary>SignalR's default looks for the long claim name. Our tokens keep <c>sub</c>.</summary>
internal sealed class UserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection) =>
        connection.User.FindFirst(AuthClaims.UserId)?.Value;
}
