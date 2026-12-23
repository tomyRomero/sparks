using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Common.Data;
using Sparks.Api.Realtime;

namespace Sparks.Api.Posts.Services;

/// <summary>
/// Tells everyone looking at a post that its likes or comments changed. The
/// write it follows is already saved, so a failure here is logged and nothing more.
/// </summary>
public sealed class PostNotifier(
    SparksDbContext db,
    IHubContext<RealtimeHub, IRealtimeClient> hub,
    ILogger<PostNotifier> logger)
{
    public async Task ChangedAsync(long postId, CancellationToken ct)
    {
        try
        {
            var read = await db.ReadPostsAsync(db.Posts.AsNoTracking().Where(post => post.Id == postId), viewerId: null, ct);
            if (read is [var post])
            {
                await hub.Clients.Viewers(postId).PostChanged(
                    new PostChangedEvent(post.Id, post.LikeCount, post.CommentCount, post.Likers, post.LastComments));
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Couldn't push a post's new likes and comments");
        }
    }
}
