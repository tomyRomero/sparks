using System.ComponentModel.DataAnnotations;
using Sparks.Api.Common.Constants;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Posts.Models;

/// <param name="LastComments">Replies included, oldest first.</param>
public sealed record PostResponse(
    long Id,
    SparkKind Kind,
    string Body,
    string? ImageUrl,
    string? ImageDescription,
    string? AiPrompt,
    DateTime CreatedAt,
    DateTime? EditedAt,
    PostAuthor Author,
    int LikeCount,
    int CommentCount,
    bool LikedByMe,
    IReadOnlyList<UserSummary> Likers,
    IReadOnlyList<CommentPreview> LastComments)
{
    public const int LikersShown = 5;
    public const int CommentsShown = 3;
}

/// <param name="FollowedByMe">Always false for guests and on the viewer's own sparks.</param>
public sealed record PostAuthor(long Id, string Username, string DisplayName, string? AvatarUrl, bool FollowedByMe);

public sealed record CommentPreview(long Id, string Body, UserSummary Author)
{
    public const int ExcerptLength = 280;
}

public sealed record CreatePostRequest
{
    [Required]
    public SparkKind? Kind { get; init; }

    [Required, StringLength(InputLimits.PostBodyMaxLength)]
    public string Body { get; init; } = string.Empty;

    [StringLength(InputLimits.AiPromptMaxLength)]
    public string? AiPrompt { get; init; }

    [StringLength(InputLimits.StorageKeyMaxLength)]
    public string? ImageKey { get; init; }

    [StringLength(InputLimits.ImageDescriptionMaxLength)]
    public string? ImageDescription { get; init; }
}

public sealed record UpdatePostRequest
{
    [Required, StringLength(InputLimits.PostBodyMaxLength)]
    public string Body { get; init; } = string.Empty;
}

public sealed record PostFeedQuery : PageRequest
{
    /// <summary>Repeat <c>kind</c> for several. None means every kind.</summary>
    [MaxLength(PostFilters.MaxKinds)]
    public SparkKind[] Kind { get; init; } = [];

    public bool Pictures { get; init; }

    /// <summary>The viewer's own sparks are in it too. Needs a signed-in user.</summary>
    public bool Following { get; init; }

    [StringLength(InputLimits.SearchMaxLength)]
    public string? Q { get; init; }
}

public sealed record TopPostsQuery : PageRequest
{
    [MaxLength(PostFilters.MaxKinds)]
    public SparkKind[] Kind { get; init; } = [];

    public bool Pictures { get; init; }

    public bool Following { get; init; }

    [Range(1, 30)]
    public int Days { get; init; } = 7;
}

public static class PostFilters
{
    public const int MaxKinds = 10;
}

public sealed record LikeState(bool Liked, int LikeCount);
