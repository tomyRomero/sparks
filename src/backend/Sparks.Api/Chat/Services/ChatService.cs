using System.Linq.Expressions;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Data;
using Sparks.Api.Chat.Models;
using Sparks.Api.Common;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Models;
using Sparks.Api.Posts.Services;
using Sparks.Api.Realtime;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Models;
using Sparks.Api.Users.Services;

namespace Sparks.Api.Chat.Services;

public sealed class ChatService(
    SparksDbContext db, TimeProvider time, DemoAccount demo, IHubContext<RealtimeHub, IRealtimeClient> hub)
{
    /// <summary>Conversations nobody has written in stay out.</summary>
    public async Task<CursorPage<ConversationResponse>> GetInboxAsync(
        Reader reader, InboxQuery query, CancellationToken ct)
    {
        var userId = reader.UserId;
        var messages = await MessagesForAsync(reader, ct);
        var conversations = db.Conversations.AsNoTracking()
            .Where(conversation => (conversation.UserAId == userId || conversation.UserBId == userId)
                && messages.Any(message => message.ConversationId == conversation.Id));

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var text = query.Q.Trim();
            conversations = conversations.Where(conversation => conversation.UserAId == userId
                ? conversation.UserB.Username.Contains(text) || conversation.UserB.DisplayName.Contains(text)
                : conversation.UserA.Username.Contains(text) || conversation.UserA.DisplayName.Contains(text));
        }

        if (query.Cursor is not null)
        {
            var key = OpaqueCursor.Decode(query.Cursor, partCount: 2);
            var (at, id) = (OpaqueCursor.ToTime(key[0]), key[1]);
            conversations = conversations.Where(conversation => conversation.LastMessageAt < at
                || (conversation.LastMessageAt == at && conversation.Id < id));
        }

        var fetched = await ReadAsync(
            conversations
                .OrderByDescending(conversation => conversation.LastMessageAt)
                .ThenByDescending(conversation => conversation.Id)
                .Take(query.Limit + 1),
            messages,
            userId,
            ct);

        return CursorPage.From(
            fetched, query.Limit, conversation => [conversation.LastMessageAt.Ticks, conversation.Id]);
    }

    public async Task<(long ConversationId, bool Created)> OpenAsync(
        long userId, string username, CancellationToken ct)
    {
        var otherId = await db.Users.IdOfAsync(username, ct);
        if (otherId == userId)
        {
            throw ChatErrors.CannotMessageYourself();
        }

        var (userAId, userBId) = ConversationEntity.OrderPair(userId, otherId);
        if (await FindPairAsync(userAId, userBId, ct) is { } existing)
        {
            return (existing, false);
        }

        var now = time.GetUtcNow().UtcDateTime;
        var conversation = new ConversationEntity
        {
            UserAId = userAId,
            UserBId = userBId,
            CreatedAt = now,
            LastMessageAt = now,
        };
        db.Conversations.Add(conversation);
        try
        {
            await db.SaveChangesAsync(ct);
            return (conversation.Id, true);
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            // The other member opened it at the same moment, so use theirs.
            db.ChangeTracker.Clear();
            return (await FindPairAsync(userAId, userBId, ct) ?? throw UserErrors.UserNotFound(), false);
        }
        catch (DbUpdateException ex) when (ex.IsForeignKeyViolation())
        {
            // The account was deleted since the lookup.
            throw UserErrors.UserNotFound();
        }
    }

    /// <summary>Anyone else gets the same 404 as for a conversation that doesn't exist.</summary>
    public async Task<ConversationResponse> GetAsync(long conversationId, Reader reader, CancellationToken ct) =>
        (await ReadAsync(
            db.Conversations.AsNoTracking().Where(conversation => conversation.Id == conversationId
                && (conversation.UserAId == reader.UserId || conversation.UserBId == reader.UserId)),
            await MessagesForAsync(reader, ct),
            reader.UserId,
            ct)).SingleOrDefault()
        ?? throw ChatErrors.ConversationNotFound();

    public async Task<CursorPage<MessageResponse>> GetMessagesAsync(
        long conversationId, Reader reader, PageRequest page, CancellationToken ct)
    {
        await FindOtherParticipantAsync(conversationId, reader.UserId, ct);
        var messages = await MessagesForAsync(reader, ct);
        var fetched = await messages
            .Where(message => message.ConversationId == conversationId)
            .NewestFirst(page)
            .Select(ToMessageResponse)
            .ToListAsync(ct);
        return CursorPage.From(fetched, page.Limit, message => [message.Id]);
    }

    /// <summary>A message already saved under the same key is returned, not sent again.</summary>
    public async Task<MessageResponse> SendAsync(
        long conversationId, long senderId, SendMessageRequest request, CancellationToken ct)
    {
        var recipientId = await FindOtherParticipantAsync(conversationId, senderId, ct);
        if (request.SharedPostId is { } postId && !await db.Posts.AnyAsync(post => post.Id == postId, ct))
        {
            throw PostErrors.PostNotFound();
        }

        var sentAt = time.GetUtcNow().UtcDateTime;
        long messageId;
        try
        {
            messageId = await db.InTransactionAsync(
                async () =>
                {
                    var message = new MessageEntity
                    {
                        ConversationId = conversationId,
                        SenderId = senderId,
                        Key = request.Key,
                        Body = request.Body.Trim(),
                        SharedPostId = request.SharedPostId,
                        CreatedAt = sentAt,
                    };
                    db.Messages.Add(message);
                    await db.SaveChangesAsync(ct);

                    // Only moves forward, in case a message sent a moment later commits first.
                    await db.Conversations
                        .Where(conversation => conversation.Id == conversationId && conversation.LastMessageAt < sentAt)
                        .ExecuteUpdateAsync(set => set.SetProperty(conversation => conversation.LastMessageAt, sentAt), ct);
                    return message.Id;
                },
                ct);
        }
        catch (DbUpdateException ex) when (ex.IsForeignKeyViolation())
        {
            // Since the checks above, an account was deleted and the conversation with it, or else the spark was.
            await FindOtherParticipantAsync(conversationId, senderId, ct);
            throw PostErrors.PostNotFound();
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            return await db.Messages.AsNoTracking()
                .Where(sent => sent.ConversationId == conversationId && sent.SenderId == senderId && sent.Key == request.Key)
                .Select(ToMessageResponse)
                .SingleAsync(ct);
        }

        // The message is saved. The recipient should hear of it even if the sender has gone.
        var response = await db.Messages.AsNoTracking()
            .Where(saved => saved.Id == messageId)
            .Select(ToMessageResponse)
            .SingleOrDefaultAsync(CancellationToken.None)
            ?? throw ChatErrors.ConversationNotFound();
        await hub.Clients.Members(senderId, recipientId).MessageReceived(response);
        return response;
    }

    /// <summary>Only up to a message the member has seen. Later ones stay unread.</summary>
    public async Task MarkReadAsync(long conversationId, long userId, long upToMessageId, CancellationToken ct)
    {
        var senderId = await FindOtherParticipantAsync(conversationId, userId, ct);
        DateTime? readAt = time.GetUtcNow().UtcDateTime;
        var marked = await db.Messages
            .Where(message => message.ConversationId == conversationId
                && message.SenderId == senderId
                && message.ReadAt == null
                && message.Id <= upToMessageId)
            .ExecuteUpdateAsync(set => set.SetProperty(message => message.ReadAt, readAt), ct);

        if (marked > 0)
        {
            await hub.Clients.Member(senderId)
                .MessagesRead(new MessagesReadEvent(conversationId, userId, upToMessageId, readAt.Value));
        }
    }

    public async Task<int> CountUnreadAsync(Reader reader, CancellationToken ct)
    {
        var userId = reader.UserId;
        var messages = await MessagesForAsync(reader, ct);
        return await messages.CountAsync(
            message => message.SenderId != userId
                && message.ReadAt == null
                && (message.Conversation.UserAId == userId || message.Conversation.UserBId == userId),
            ct);
    }

    /// <summary>Null when the member isn't in the conversation.</summary>
    public Task<long?> OtherParticipantAsync(long conversationId, long userId, CancellationToken ct) =>
        db.Conversations
            .Where(conversation => conversation.Id == conversationId
                && (conversation.UserAId == userId || conversation.UserBId == userId))
            .Select(conversation => (long?)(conversation.UserAId == userId ? conversation.UserBId : conversation.UserAId))
            .SingleOrDefaultAsync(ct);

    private Task<long?> FindPairAsync(long userAId, long userBId, CancellationToken ct) =>
        db.Conversations
            .Where(conversation => conversation.UserAId == userAId && conversation.UserBId == userBId)
            .Select(conversation => (long?)conversation.Id)
            .SingleOrDefaultAsync(ct);

    private async Task<long> FindOtherParticipantAsync(long conversationId, long userId, CancellationToken ct) =>
        await OtherParticipantAsync(conversationId, userId, ct) ?? throw ChatErrors.ConversationNotFound();

    /// <summary>A demo visitor sees what was seeded and what came during their visit.</summary>
    private async Task<IQueryable<MessageEntity>> MessagesForAsync(Reader reader, CancellationToken ct)
    {
        var messages = db.Messages.AsNoTracking();
        if (await demo.FindSeedingAsync(reader.UserId, ct) is not { } seededAt)
        {
            return messages;
        }

        var arrivedAt = await db.Sessions
            .Where(session => session.Id == reader.SessionId)
            .Select(session => session.CreatedAt)
            .SingleAsync(ct);
        return messages.Where(message => message.CreatedAt <= seededAt || message.CreatedAt >= arrivedAt);
    }

    /// <summary>
    /// Last messages come in a second query. Joined, EF Core would rank every message in the database.
    /// </summary>
    private async Task<List<ConversationResponse>> ReadAsync(
        IQueryable<ConversationEntity> conversations,
        IQueryable<MessageEntity> messages,
        long viewerId,
        CancellationToken ct)
    {
        var read = await conversations.Select(ToConversationResponse(messages, viewerId)).ToListAsync(ct);
        if (read.Count == 0)
        {
            return read;
        }

        var ids = read.Select(conversation => conversation.Id).ToArray();
        var lastIds = messages
            .Where(message => ids.Contains(message.ConversationId))
            .GroupBy(message => message.ConversationId)
            .Select(sent => sent.Max(message => message.Id));
        var lastMessages = await db.Messages.AsNoTracking()
            .Where(message => lastIds.Contains(message.Id))
            .Select(ToMessageResponse)
            .ToDictionaryAsync(message => message.ConversationId, ct);
        return read.ConvertAll(conversation =>
            conversation with { LastMessage = lastMessages.GetValueOrDefault(conversation.Id) });
    }

    /// <summary><see cref="ReadAsync"/> adds the last message.</summary>
    private static Expression<Func<ConversationEntity, ConversationResponse>> ToConversationResponse(
        IQueryable<MessageEntity> messages, long viewerId) =>
        conversation => new ConversationResponse(
            conversation.Id,
            new UserSummary(
                conversation.UserAId == viewerId ? conversation.UserBId : conversation.UserAId,
                conversation.UserAId == viewerId ? conversation.UserB.Username : conversation.UserA.Username,
                conversation.UserAId == viewerId ? conversation.UserB.DisplayName : conversation.UserA.DisplayName,
                FileUrls.Of(conversation.UserAId == viewerId ? conversation.UserB.AvatarKey : conversation.UserA.AvatarKey)),
            LastMessage: null,
            messages.Count(message => message.ConversationId == conversation.Id
                && message.SenderId != viewerId
                && message.ReadAt == null),
            conversation.LastMessageAt);

    private static readonly Expression<Func<MessageEntity, MessageResponse>> ToMessageResponse =
        message => new MessageResponse(
            message.Id,
            message.ConversationId,
            message.SenderId,
            message.Body,
            message.SharedPost == null
                ? null
                : new SharedSparkResponse(
                    message.SharedPost.Id,
                    message.SharedPost.Kind,
                    Excerpt.Of(message.SharedPost.Body.Substring(0, SharedSparkResponse.ExcerptLength)),
                    FileUrls.Of(message.SharedPost.ImageKey),
                    new UserSummary(
                        message.SharedPost.Author.Id,
                        message.SharedPost.Author.Username,
                        message.SharedPost.Author.DisplayName,
                        FileUrls.Of(message.SharedPost.Author.AvatarKey)),
                    message.SharedPost.CreatedAt),
            message.CreatedAt,
            message.ReadAt,
            message.Key);
}

/// <summary>The demo's visitors share a member and differ only by session.</summary>
public readonly record struct Reader(long UserId, long SessionId);
