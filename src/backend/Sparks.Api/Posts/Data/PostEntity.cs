using Sparks.Api.Common.Data;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Posts.Data;

public class PostEntity : IHasId
{
    public long Id { get; set; }

    public long AuthorId { get; set; }
    public UserEntity Author { get; set; } = null!;

    public SparkKind Kind { get; set; }

    public required string Body { get; set; }

    public string? ImageKey { get; set; }

    public string? ImageDescription { get; set; }

    /// <summary>Null for sparks written by hand.</summary>
    public string? AiPrompt { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? EditedAt { get; set; }

    public ICollection<CommentEntity> Comments { get; } = [];
    public ICollection<PostLikeEntity> Likes { get; } = [];
}
