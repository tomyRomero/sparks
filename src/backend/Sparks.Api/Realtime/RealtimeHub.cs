using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Services;
using Sparks.Api.Presence.Services;
using Sparks.Api.Users.Services;

namespace Sparks.Api.Realtime;

/// <summary>Writes go through the REST API and are pushed from there. The hub only carries events.</summary>
[Authorize]
public sealed class RealtimeHub(
    ChatService chat,
    PresenceService presence,
    UserService users,
    SessionConnections connections,
    EndedSessions endedSessions,
    TimeProvider time) : Hub<IRealtimeClient>
{
    public const string Path = "/hubs/live";

    /// <summary>More than a screen ever starts or stops showing at once.</summary>
    private const int MaxPostsPerCall = 50;

    /// <summary>More than a tab ever shows.</summary>
    private const int MaxPostsPerConnection = 200;

    /// <summary>The website signals typing every 3 seconds.</summary>
    private static readonly TimeSpan TypingEvery = TimeSpan.FromSeconds(2);

    /// <summary>Needs no lock, because a connection's calls run one at a time.</summary>
    private HashSet<long> Watched => (HashSet<long>)(Context.Items[nameof(Watched)] ??= new HashSet<long>());

    public override async Task OnConnectedAsync()
    {
        // First, since it can fail, and then OnDisconnectedAsync won't run to undo the rest.
        await presence.ConnectedAsync(Context.User!.GetUserId(), Context.ConnectionAborted);

        // Added first. A session that ends right now is caught by this check, or closed by EndedSessions.
        connections.Add(Context);
        if (endedSessions.Contains(Context.User!.GetSessionId()))
        {
            Context.Abort();
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        connections.Remove(Context);
        presence.Disconnected(Context.User!.GetUserId());
        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Ignored when it comes too often, and for a conversation the caller isn't in, revealing nothing.
    /// </summary>
    public async Task Typing(long conversationId)
    {
        var userId = Context.User!.GetUserId();
        if (IsTypingNews()
            && await chat.OtherParticipantAsync(conversationId, userId, Context.ConnectionAborted) is { } recipient)
        {
            await Clients.Member(recipient).Typing(new TypingEvent(conversationId, userId));
        }
    }

    /// <summary>Takes any id, since posts are public.</summary>
    public async Task WatchPosts(long[] postIds)
    {
        foreach (var id in postIds.Take(MaxPostsPerCall))
        {
            if (Watched.Count < MaxPostsPerConnection && Watched.Add(id))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, RealtimeExtensions.PostGroup(id), Context.ConnectionAborted);
            }
        }
    }

    /// <summary>A closed connection leaves its groups by itself.</summary>
    public async Task UnwatchPosts(long[] postIds)
    {
        foreach (var id in postIds.Take(MaxPostsPerCall).Where(Watched.Remove))
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, RealtimeExtensions.PostGroup(id), Context.ConnectionAborted);
        }
    }

    public async Task TypingOnPost(long postId)
    {
        if (!IsTypingNews())
        {
            return;
        }

        var member = await users.GetSummaryAsync(Context.User!.GetUserId(), Context.ConnectionAborted);
        await Clients.OthersInGroup(RealtimeExtensions.PostGroup(postId)).PostTyping(new PostTypingEvent(postId, member));
    }

    private bool IsTypingNews()
    {
        var now = time.GetUtcNow();
        if (Context.Items[nameof(TypingEvery)] is DateTimeOffset last && now - last < TypingEvery)
        {
            return false;
        }

        Context.Items[nameof(TypingEvery)] = now;
        return true;
    }
}
