using Sparks.Api.Posts.Data;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Posts.Models;

/// <summary>A spark shown small beside a message, a comment or an activity item.</summary>
public sealed record SharedSparkResponse(
    long Id,
    SparkKind Kind,
    string Body,
    string? ImageUrl,
    UserSummary Author,
    DateTime CreatedAt)
{
    public const int ExcerptLength = 300;
}
