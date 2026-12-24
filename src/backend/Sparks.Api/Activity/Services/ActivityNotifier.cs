using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Activity.Models;
using Sparks.Api.Common;
using Sparks.Api.Common.Data;
using Sparks.Api.Realtime;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Activity.Services;

/// <summary>
/// Tells a member about something already saved. It finishes even if the request is abandoned, and a failure is only
/// logged.
/// </summary>
public sealed class ActivityNotifier(
    SparksDbContext db,
    IHubContext<RealtimeHub, IRealtimeClient> hub,
    ILogger<ActivityNotifier> logger)
{
    private const int ExcerptLength = 140;

    public Task PostLikedAsync(long postId, long likerId) =>
        TryAsync(async () =>
        {
            var post = await db.Posts.AsNoTracking()
                .Where(post => post.Id == postId)
                .Select(post => new { post.AuthorId, Excerpt = Excerpt.Of(post.Body.Substring(0, ExcerptLength)) })
                .SingleOrDefaultAsync();
            if (post is not null && post.AuthorId != likerId)
            {
                await SendAsync(post.AuthorId, ActivityKind.PostLike, likerId, postId, commentId: null, post.Excerpt);
            }
        });

    public Task CommentLikedAsync(long commentId, long likerId) =>
        TryAsync(async () =>
        {
            var comment = await db.Comments.AsNoTracking()
                .Where(comment => comment.Id == commentId)
                .Select(comment => new { comment.AuthorId, comment.PostId, Excerpt = Excerpt.Of(comment.Body.Substring(0, ExcerptLength)) })
                .SingleOrDefaultAsync();
            if (comment is not null && comment.AuthorId != likerId)
            {
                await SendAsync(comment.AuthorId, ActivityKind.CommentLike, likerId, comment.PostId, commentId, comment.Excerpt);
            }
        });

    public Task CommentedAsync(long commentId) =>
        TryAsync(async () =>
        {
            var comment = await db.Comments.AsNoTracking()
                .Where(comment => comment.Id == commentId)
                .Select(comment => new
                {
                    comment.AuthorId,
                    comment.PostId,
                    PostAuthorId = comment.Post.AuthorId,
                    ParentAuthorId = comment.ParentComment == null ? (long?)null : comment.ParentComment.AuthorId,
                    Excerpt = Excerpt.Of(comment.Body.Substring(0, ExcerptLength)),
                })
                .SingleOrDefaultAsync();
            if (comment is null)
            {
                return;
            }

            if (comment.ParentAuthorId is { } parentAuthorId && parentAuthorId != comment.AuthorId)
            {
                await SendAsync(parentAuthorId, ActivityKind.Reply, comment.AuthorId, comment.PostId, commentId, comment.Excerpt);
            }

            if (comment.PostAuthorId != comment.AuthorId && comment.PostAuthorId != comment.ParentAuthorId)
            {
                await SendAsync(comment.PostAuthorId, ActivityKind.Comment, comment.AuthorId, comment.PostId, commentId, comment.Excerpt);
            }
        });

    public Task FollowedAsync(long followerId, long followeeId) =>
        TryAsync(() => SendAsync(followeeId, ActivityKind.Follow, followerId, postId: null, commentId: null, excerpt: null));

    private async Task SendAsync(
        long recipientId, ActivityKind kind, long actorId, long? postId, long? commentId, string? excerpt)
    {
        var actor = await db.Users.AsNoTracking()
            .Where(user => user.Id == actorId)
            .Select(user => new UserSummary(user.Id, user.Username, user.DisplayName, FileUrls.Of(user.AvatarKey)))
            .SingleAsync();
        await hub.Clients.Member(recipientId).ActivityReceived(new ActivityNotice(kind, actor, postId, commentId, excerpt));
    }

    private async Task TryAsync(Func<Task> notify)
    {
        try
        {
            await notify();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Couldn't push new activity");
        }
    }
}
