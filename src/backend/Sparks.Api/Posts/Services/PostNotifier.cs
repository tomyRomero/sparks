using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Common.Data;
using Sparks.Api.Posts.Data;
using Sparks.Api.Realtime;

namespace Sparks.Api.Posts.Services;

/// <summary>
/// The write itself is saved by now. An abandoned request doesn't stop this, and a failure is only logged.
/// </summary>
public sealed class PostNotifier(
    SparksDbContext db,
    IHubContext<RealtimeHub, IRealtimeClient> hub,
    TimeProvider time,
    ILogger<PostNotifier> logger)
{
    public Task AddedAsync(PostEntity post) =>
        TryAsync(async () =>
        {
            var added = new PostAddedEvent(post.Id, post.AuthorId, post.Kind, post.ImageKey is not null, ToFollowers: false);
            await hub.Clients.All.PostAdded(added);
            var followers = await db.Follows
                .Where(follow => follow.FolloweeId == post.AuthorId)
                .Select(follow => follow.FollowerId)
                .ToArrayAsync();
            await hub.Clients.Members(followers).PostAdded(added with { ToFollowers = true });
        });

    public Task ChangedAsync(long postId) =>
        TryAsync(async () =>
        {
            // Taken before the read, which then includes every change with a lower version.
            var version = (time.GetUtcNow() - DateTimeOffset.UnixEpoch).Ticks / TimeSpan.TicksPerMicrosecond;
            var read = await db.ReadPostsAsync(
                db.Posts.AsNoTracking().Where(post => post.Id == postId), viewerId: null, CancellationToken.None);
            if (read is [var post])
            {
                await hub.Clients.Viewers(postId).PostChanged(
                    new PostChangedEvent(post.Id, version, post.LikeCount, post.CommentCount, post.Likers, post.LastComments));
            }
        });

    private async Task TryAsync(Func<Task> notify)
    {
        try
        {
            await notify();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Couldn't push a new post or a post's changes");
        }
    }
}
