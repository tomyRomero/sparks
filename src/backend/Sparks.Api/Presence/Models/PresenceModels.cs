using Sparks.Api.Users.Models;

namespace Sparks.Api.Presence.Models;

/// <param name="LastSeenAt">Null if they've never connected.</param>
public sealed record PresenceResponse(long UserId, bool Online, DateTime? LastSeenAt);

public sealed record MemberPresenceResponse(UserSummary User, bool Online, DateTime? LastSeenAt);
