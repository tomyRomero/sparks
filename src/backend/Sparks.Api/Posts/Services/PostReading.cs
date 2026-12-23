using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Common.Data;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Posts.Services;

/// <summary>Posts as every page and live update shows them.</summary>
internal static class PostReading
{
    /// <summary>
    /// Reads the posts a query finds, then who liked them and their last
    /// comments. In one query EF Core would rank every like and comment in
    /// the database first.
    /// </summary>
    public static async Task<List<PostResponse>> ReadPostsAsync(
        this SparksDbContext db, IQueryable<PostEntity> posts, long? viewerId, CancellationToken ct)
    {
        var read = await posts.Select(ToResponse(db, viewerId)).ToListAsync(ct);
        if (read.Count == 0)
        {
            return read;
        }

        var ids = read.Select(post => post.Id).ToArray();
        var likers = await LikersAsync(db, ids, ct);
        var comments = await LastCommentsAsync(db, ids, ct);
        return read.ConvertAll(post => post with
        {
            Likers = likers.GetValueOrDefault(post.Id, []),
            LastComments = comments.GetValueOrDefault(post.Id, []),
        });
    }

    /// <summary>Reads posts to stand small beside something about them, by id.</summary>
    public static Task<Dictionary<long, SharedSparkResponse>> ReadSharedAsync(
        this SparksDbContext db, IEnumerable<long> postIds, CancellationToken ct) =>
        db.Posts.AsNoTracking()
            .Where(post => postIds.Contains(post.Id))
            .Select(post => new SharedSparkResponse(
                post.Id,
                post.Kind,
                post.Body.Substring(0, SharedSparkResponse.ExcerptLength),
                FileUrls.Of(post.ImageKey),
                new UserSummary(
                    post.Author.Id, post.Author.Username, post.Author.DisplayName, FileUrls.Of(post.Author.AvatarKey)),
                post.CreatedAt))
            .ToDictionaryAsync(post => post.Id, ct);

    /// <summary>A post with its counts, computed in SQL.</summary>
    private static Expression<Func<PostEntity, PostResponse>> ToResponse(
        SparksDbContext db, long? viewerId) => post => new PostResponse(
        post.Id,
        post.Kind,
        post.Body,
        FileUrls.Of(post.ImageKey),
        post.AiPrompt,
        post.CreatedAt,
        post.EditedAt,
        new PostAuthor(
            post.Author.Id,
            post.Author.Username,
            post.Author.DisplayName,
            FileUrls.Of(post.Author.AvatarKey),
            viewerId != null && db.Follows.Any(follow => follow.FollowerId == viewerId && follow.FolloweeId == post.AuthorId)),
        post.Likes.Count,
        post.Comments.Count,
        viewerId != null && post.Likes.Any(like => like.UserId == viewerId),
        Array.Empty<UserSummary>(),
        Array.Empty<CommentPreview>());

    private static Task<Dictionary<long, List<UserSummary>>> LikersAsync(
        SparksDbContext db, long[] postIds, CancellationToken ct) =>
        db.Posts
            .Where(post => postIds.Contains(post.Id))
            .Select(post => new
            {
                post.Id,
                Likers = post.Likes
                    // Said again so that only these posts' likes are ranked.
                    .Where(like => postIds.Contains(like.PostId))
                    .OrderByDescending(like => like.CreatedAt)
                    .ThenByDescending(like => like.UserId)
                    .Take(PostResponse.LikersShown)
                    .Select(like => new UserSummary(
                        like.User.Id, like.User.Username, like.User.DisplayName, FileUrls.Of(like.User.AvatarKey)))
                    .ToList(),
            })
            .ToDictionaryAsync(post => post.Id, post => post.Likers, ct);

    private static async Task<Dictionary<long, List<CommentPreview>>> LastCommentsAsync(
        SparksDbContext db, long[] postIds, CancellationToken ct)
    {
        var newestFirst = await db.Posts
            .Where(post => postIds.Contains(post.Id))
            .Select(post => new
            {
                post.Id,
                Comments = post.Comments
                    .Where(comment => postIds.Contains(comment.PostId))
                    .OrderByDescending(comment => comment.Id)
                    .Take(PostResponse.CommentsShown)
                    .Select(comment => new CommentPreview(
                        comment.Id,
                        comment.Body.Substring(0, CommentPreview.ExcerptLength),
                        new UserSummary(
                            comment.Author.Id,
                            comment.Author.Username,
                            comment.Author.DisplayName,
                            FileUrls.Of(comment.Author.AvatarKey))))
                    .ToList(),
            })
            .ToListAsync(ct);
        return newestFirst.ToDictionary(post => post.Id, post => Enumerable.Reverse(post.Comments).ToList());
    }
}
