using Sparks.Api.Users.Data;

namespace Sparks.Api.Chat.Data;

/// <summary>The lower user id goes first, which lets a unique index hold each pair to one conversation.</summary>
public class ConversationEntity
{
    public long Id { get; set; }

    public long UserAId { get; set; }
    public UserEntity UserA { get; set; } = null!;

    public long UserBId { get; set; }
    public UserEntity UserB { get; set; } = null!;

    public DateTime CreatedAt { get; set; }

    public DateTime LastMessageAt { get; set; }

    public ICollection<MessageEntity> Messages { get; } = [];

    public static (long UserAId, long UserBId) OrderPair(long first, long second) =>
        first < second ? (first, second) : (second, first);
}
