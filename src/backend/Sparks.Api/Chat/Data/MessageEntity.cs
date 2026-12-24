using Sparks.Api.Common.Data;
using Sparks.Api.Posts.Data;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Chat.Data;

public class MessageEntity : IHasId
{
    public long Id { get; set; }

    public long ConversationId { get; set; }
    public ConversationEntity Conversation { get; set; } = null!;

    public long SenderId { get; set; }
    public UserEntity Sender { get; set; } = null!;

    /// <summary>Made by the sender. The same key again is the same message, not a second one.</summary>
    public Guid? Key { get; set; }

    /// <summary>Empty when the message only shares a spark.</summary>
    public required string Body { get; set; }

    /// <summary>Null for a plain message, and once the spark is deleted.</summary>
    public long? SharedPostId { get; set; }
    public PostEntity? SharedPost { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? ReadAt { get; set; }
}
