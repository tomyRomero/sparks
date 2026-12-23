using Sparks.Api.Posts.Data;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Posts.Models;

/// <summary>A spark beside something about it, a message or a comment: enough to draw it small and link to it.</summary>
/// <param name="Body">The start of its text, up to <see cref="ExcerptLength"/> characters.</param>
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
