using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Models;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Activity.Models;

public enum ActivityKind
{
    PostLike,

    CommentLike,

    Comment,

    Reply,

    Follow,
}

/// <summary>
/// One row of the activity page. Likes on one thing fold into one item, and so do a day's new followers.
/// </summary>
public sealed record ActivityItem(
    ActivityKind Kind,
    DateTime At,
    IReadOnlyList<UserSummary> Actors,
    int Count,
    long? PostId,
    SharedSparkResponse? Post,
    long? CommentId,
    string? Excerpt,
    bool Unread);

public sealed record ActivityNotice(ActivityKind Kind, UserSummary Actor, long? PostId, long? CommentId, string? Excerpt);

public enum ActivityFilter
{
    Likes,
    Comments,
    Replies,
    Follows,
}

public sealed record ActivityQuery : PageRequest
{
    public ActivityFilter? Filter { get; init; }
}

public sealed record MarkActivityReadRequest
{
    /// <summary>The newest item the member has seen. What arrives while the page is open stays unread.</summary>
    [Required]
    public DateTimeOffset? UpTo { get; init; }
}

public sealed record UnreadActivity(int Count);
