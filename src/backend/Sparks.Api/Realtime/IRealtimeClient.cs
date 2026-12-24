using Sparks.Api.Activity.Models;
using Sparks.Api.Chat.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Presence.Models;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Realtime;

public interface IRealtimeClient
{
    Task MessageReceived(MessageResponse message);

    Task MessagesRead(MessagesReadEvent read);

    Task Typing(TypingEvent typing);

    /// <summary>Sent to every signed-in member.</summary>
    Task PresenceChanged(PresenceResponse presence);

    Task ActivityReceived(ActivityNotice notice);

    /// <summary>Sent to every signed-in member, and once more to the author's followers.</summary>
    Task PostAdded(PostAddedEvent added);

    /// <summary>Sent to everyone with the post on screen.</summary>
    Task PostChanged(PostChangedEvent changed);

    Task PostTyping(PostTypingEvent typing);
}

public sealed record MessagesReadEvent(long ConversationId, long ReaderId, long UpToMessageId, DateTime ReadAt);

public sealed record TypingEvent(long ConversationId, long UserId);

/// <summary>Only what tells whether a page would list it.</summary>
public sealed record PostAddedEvent(long PostId, long AuthorId, SparkKind Kind, bool HasPicture, bool ToFollowers);

/// <summary>Whether the viewer likes it isn't here, since that differs per member.</summary>
/// <param name="Version">Rises with every change. A page drops one that arrives late.</param>
public sealed record PostChangedEvent(
    long PostId,
    long Version,
    int LikeCount,
    int CommentCount,
    IReadOnlyList<UserSummary> Likers,
    IReadOnlyList<CommentPreview> LastComments);

public sealed record PostTypingEvent(long PostId, UserSummary Member);
