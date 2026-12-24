using System.ComponentModel.DataAnnotations;

namespace Sparks.Api.Users.Models;

public sealed record FollowState(bool Following, int FollowerCount);

/// <param name="FollowedByMe">Always false for guests.</param>
public sealed record MemberResponse(
    long Id,
    string Username,
    string DisplayName,
    string? AvatarUrl,
    string? Bio,
    bool FollowedByMe);

public sealed record SuggestionsQuery
{
    [Range(1, 20)]
    public int Limit { get; init; } = 5;
}
