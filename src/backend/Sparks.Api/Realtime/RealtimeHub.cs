using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Sparks.Api.Auth.Services;
using Sparks.Api.Chat.Services;
using Sparks.Api.Presence.Services;
using Sparks.Api.Users.Services;

namespace Sparks.Api.Realtime;

/// <summary>
/// Each signed-in tab's live connection. Events are addressed by user id, so
/// every tab gets them; a post's own go to the tabs showing it. Writes go
/// through the REST API and are pushed from there; connections also drive
/// presence.
/// </summary>
[Authorize]
public sealed class RealtimeHub(ChatService chat, PresenceService presence, UserService users) : Hub<IRealtimeClient>
{
    public const string Path = "/hubs/live";

    /// <summary>More than a screen ever starts or stops showing at once.</summary>
    private const int MaxPostsPerCall = 50;

    public override async Task OnConnectedAsync()
    {
        await presence.ConnectedAsync(Context.User!.GetUserId(), Context.ConnectionAborted);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        presence.Disconnected(Context.User!.GetUserId());
        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Tells the other participant the caller is typing. Clients send it at
    /// most every few seconds while the member types. A conversation the
    /// caller isn't in is ignored, revealing nothing.
    /// </summary>
    public async Task Typing(long conversationId)
    {
        var userId = Context.User!.GetUserId();
        if (await chat.OtherParticipantAsync(conversationId, userId, Context.ConnectionAborted) is { } recipient)
        {
            await Clients.Member(recipient).Typing(new TypingEvent(conversationId, userId));
        }
    }

    /// <summary>
    /// Follows the likes, comments and typing of the posts the tab started
    /// showing. Posts are public, so any id will do.
    /// </summary>
    public Task WatchPosts(long[] postIds) =>
        Task.WhenAll(postIds.Take(MaxPostsPerCall).Select(id =>
            Groups.AddToGroupAsync(Context.ConnectionId, RealtimeExtensions.PostGroup(id), Context.ConnectionAborted)));

    /// <summary>Stops following posts the tab no longer shows. A closed connection leaves them all by itself.</summary>
    public Task UnwatchPosts(long[] postIds) =>
        Task.WhenAll(postIds.Take(MaxPostsPerCall).Select(id =>
            Groups.RemoveFromGroupAsync(Context.ConnectionId, RealtimeExtensions.PostGroup(id), Context.ConnectionAborted)));

    /// <summary>
    /// Tells everyone else showing a post that the caller is writing a
    /// comment on it. Clients send it as they do <see cref="Typing"/>.
    /// </summary>
    public async Task TypingOnPost(long postId)
    {
        var member = await users.GetSummaryAsync(Context.User!.GetUserId(), Context.ConnectionAborted);
        await Clients.OthersInGroup(RealtimeExtensions.PostGroup(postId)).PostTyping(new PostTypingEvent(postId, member));
    }
}
