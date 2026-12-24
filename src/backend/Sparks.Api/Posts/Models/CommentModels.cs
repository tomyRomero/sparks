using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Constants;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Posts.Models;

/// <param name="ReplyCount">Direct replies only.</param>
public sealed record CommentResponse(
    long Id,
    long PostId,
    long? ParentCommentId,
    string Body,
    DateTime CreatedAt,
    DateTime? EditedAt,
    UserSummary Author,
    int LikeCount,
    int ReplyCount,
    bool LikedByMe)
{
    /// <summary>Only filled in a list of one member's comments.</summary>
    public SharedSparkResponse? Post { get; init; }
}

public sealed record CommentRequest
{
    [Required, StringLength(InputLimits.CommentBodyMaxLength)]
    public string Body { get; init; } = string.Empty;
}
