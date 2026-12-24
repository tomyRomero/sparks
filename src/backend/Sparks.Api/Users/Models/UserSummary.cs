namespace Sparks.Api.Users.Models;

public sealed record UserSummary(long Id, string Username, string DisplayName, string? AvatarUrl);
