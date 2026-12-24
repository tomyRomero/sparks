using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Constants;
using Sparks.Api.Common.Models;

namespace Sparks.Api.Users.Models;

/// <summary>Anyone can read this. It never includes the email.</summary>
public sealed record ProfileResponse(
    long Id,
    string Username,
    string DisplayName,
    string? Bio,
    string? AvatarUrl,
    DateTime JoinedAt,
    int PostCount,
    int LikesReceived,
    string? CoverUrl,
    int FollowerCount,
    int FollowingCount,
    bool FollowedByMe,
    bool FollowsMe);

public sealed record UserPostsQuery : PageRequest
{
    public bool Pictures { get; init; }
}

/// <summary>A blank bio clears it.</summary>
public sealed record UpdateProfileRequest
{
    [Required, StringLength(InputLimits.DisplayNameMaxLength)]
    public string DisplayName { get; init; } = string.Empty;

    [StringLength(InputLimits.BioMaxLength)]
    public string? Bio { get; init; }
}

public sealed record UserSearchQuery : PageRequest
{
    [StringLength(InputLimits.SearchMaxLength)]
    public string? Q { get; init; }
}
