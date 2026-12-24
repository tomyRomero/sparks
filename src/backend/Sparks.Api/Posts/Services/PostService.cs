using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Hybrid;
using Sparks.Api.Activity.Services;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Errors;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Data;
using Sparks.Api.Posts.Models;
using Sparks.Api.Storage.Services;

namespace Sparks.Api.Posts.Services;

public sealed class PostService(
    SparksDbContext db,
    IDbContextFactory<SparksDbContext> contexts,
    HybridCache cache,
    TimeProvider time,
    UploadRegister uploads,
    DemoAccount demo,
    ActivityNotifier activity,
    PostNotifier watchers)
{
    private static readonly HybridCacheEntryOptions SharedRankingLifetime = new()
    {
        Expiration = TimeSpan.FromMinutes(1),
        LocalCacheExpiration = TimeSpan.FromMinutes(1),
    };

    public Task<CursorPage<PostResponse>> GetFeedAsync(PostFeedQuery query, long? viewerId, CancellationToken ct)
    {
        var posts = Filter(db.Posts.AsNoTracking(), query.Kind, query.Pictures, query.Q);
        return PageAsync(query.Following ? FromFollowed(posts, viewerId) : posts, query, viewerId, ct);
    }

    public Task<int> CountMatchingAsync(string q, CancellationToken ct) =>
        Filter(db.Posts, kinds: [], pictures: false, q).CountAsync(ct);

    /// <summary>
    /// The shared first page (not Following's) is ranked at most once a minute. Its counts and likes are read fresh.
    /// A post can move between pages as likes change.
    /// </summary>
    public async Task<CursorPage<PostResponse>> GetTopAsync(TopPostsQuery query, long? viewerId, CancellationToken ct)
    {
        var ranked = query.Following || query.Cursor is not null
            ? await RankTopAsync(db, query, viewerId, ct)
            : await cache.GetOrCreateAsync(
                TopRankingKey(query),
                query,
                async (shared, token) =>
                {
                    // Its own, since others may still wait for this when the request that started it has gone.
                    await using var own = await contexts.CreateDbContextAsync(token);
                    return await RankTopAsync(own, shared, viewerId: null, token);
                },
                SharedRankingLifetime,
                cancellationToken: ct);

        var page = CursorPage.From(ranked, query.Limit, post => [post.LikeCount, post.Id]);
        var ids = page.Items.Select(post => post.Id).ToArray();
        var read = (await db.ReadPostsAsync(db.Posts.AsNoTracking().Where(post => ids.Contains(post.Id)), viewerId, ct))
            .ToDictionary(post => post.Id);

        // A post deleted since the ranking is left out.
        return new CursorPage<PostResponse>([.. ids.Where(read.ContainsKey).Select(id => read[id])], page.NextCursor);
    }

    public Task<CursorPage<PostResponse>> GetByAuthorAsync(
        long authorId, PageRequest page, bool picturesOnly, long? viewerId, CancellationToken ct) =>
        PageAsync(
            Filter(db.Posts.AsNoTracking().Where(post => post.AuthorId == authorId), kinds: [], picturesOnly, q: null),
            page,
            viewerId,
            ct);

    /// <summary>Ordered by the post, not the like, because every post list shares one kind of cursor.</summary>
    public Task<CursorPage<PostResponse>> GetLikedByAsync(
        long userId, PageRequest page, long? viewerId, CancellationToken ct) =>
        PageAsync(
            db.Posts.AsNoTracking().Where(post => post.Likes.Any(like => like.UserId == userId)),
            page,
            viewerId,
            ct);

    public async Task<PostResponse> GetAsync(long postId, long? viewerId, CancellationToken ct) =>
        (await db.ReadPostsAsync(db.Posts.AsNoTracking().Where(post => post.Id == postId), viewerId, ct)).SingleOrDefault()
        ?? throw PostErrors.PostNotFound();

    public async Task<PostResponse> CreateAsync(long authorId, CreatePostRequest request, CancellationToken ct)
    {
        var saved = await db.InTransactionAsync(
            async () =>
            {
                if (request.ImageKey is { } imageKey)
                {
                    await ClaimImageAsync(imageKey, authorId, ct);
                }

                var post = new PostEntity
                {
                    AuthorId = authorId,
                    Kind = request.Kind!.Value,
                    Body = request.Body.Trim(),
                    ImageKey = request.ImageKey,
                    ImageDescription = request.ImageKey is null ? null : TrimToNull(request.ImageDescription),
                    AiPrompt = TrimToNull(request.AiPrompt),
                    CreatedAt = time.GetUtcNow().UtcDateTime,
                };
                db.Posts.Add(post);
                await db.SaveChangesAsync(ct);
                return post;
            },
            ct);
        await watchers.AddedAsync(saved);
        return await GetAsync(saved.Id, authorId, ct);
    }

    public async Task<PostResponse> UpdateAsync(long postId, long userId, UpdatePostRequest request, CancellationToken ct)
    {
        await demo.KeepSeededAsync(
            userId, db.Posts.Where(post => post.Id == postId).Select(post => post.CreatedAt), ct);

        // The author check is part of the update. Between two statements the post could be deleted.
        var body = request.Body.Trim();
        var editedAt = time.GetUtcNow().UtcDateTime;
        var updated = await db.Posts
            .Where(post => post.Id == postId && post.AuthorId == userId)
            .ExecuteUpdateAsync(set => set
                .SetProperty(post => post.Body, body)
                .SetProperty(post => post.EditedAt, editedAt), ct);
        if (updated == 0)
        {
            throw await RefusalAsync(postId, ct);
        }

        return await GetAsync(postId, userId, ct);
    }

    public async Task DeleteAsync(long postId, long userId, CancellationToken ct)
    {
        await demo.KeepSeededAsync(
            userId, db.Posts.Where(post => post.Id == postId).Select(post => post.CreatedAt), ct);
        var own = db.Posts.Where(post => post.Id == postId && post.AuthorId == userId);
        var imageKey = await own.Select(post => post.ImageKey).FirstOrDefaultAsync(ct);
        await db.InTransactionAsync(
            async () =>
            {
                if (await own.ExecuteDeleteAsync(ct) == 0)
                {
                    throw await RefusalAsync(postId, ct);
                }

                if (imageKey is not null)
                {
                    await uploads.ReleaseAsync(imageKey, ct);
                }
            },
            ct);
        if (imageKey is not null)
        {
            await uploads.RemoveUnusedAsync(imageKey);
        }
    }

    public async Task<LikeState> LikeAsync(long postId, long userId, CancellationToken ct)
    {
        if (!await db.Posts.AnyAsync(post => post.Id == postId, ct))
        {
            throw PostErrors.PostNotFound();
        }

        if (!await db.PostLikes.AnyAsync(like => like.PostId == postId && like.UserId == userId, ct))
        {
            db.PostLikes.Add(new PostLikeEntity { PostId = postId, UserId = userId, CreatedAt = time.GetUtcNow().UtcDateTime });
            try
            {
                await db.SaveChangesAsync(ct);
                await activity.PostLikedAsync(postId, userId);
                await watchers.ChangedAsync(postId);
            }
            catch (DbUpdateException ex) when (ex.IsUniqueViolation())
            {
                // A concurrent request liked it first. The outcome is the same.
            }
            catch (DbUpdateException ex) when (ex.IsForeignKeyViolation())
            {
                // The post was deleted since the check above.
                throw PostErrors.PostNotFound();
            }
        }

        return await LikeStateAsync(postId, userId, ct);
    }

    public async Task<LikeState> UnlikeAsync(long postId, long userId, CancellationToken ct)
    {
        if (!await db.Posts.AnyAsync(post => post.Id == postId, ct))
        {
            throw PostErrors.PostNotFound();
        }

        var theirs = db.PostLikes.Where(like => like.PostId == postId && like.UserId == userId);
        await demo.KeepSeededAsync(userId, theirs.Select(like => like.CreatedAt), ct);
        if (await theirs.ExecuteDeleteAsync(ct) > 0)
        {
            await watchers.ChangedAsync(postId);
        }

        return await LikeStateAsync(postId, userId, ct);
    }

    /// <summary>
    /// Only an image the author stored and no other post has, since deleting a post deletes its image.
    /// </summary>
    private async Task ClaimImageAsync(string key, long authorId, CancellationToken ct)
    {
        var own = StorageKeys.BelongsTo(key, StorageKeys.Images, authorId);
        if (!own || !await uploads.ClaimAsync(key, ct))
        {
            var used = own && await db.Uploads.AnyAsync(upload => upload.Key == key, ct);
            throw used ? PostErrors.ImageAlreadyUsed() : PostErrors.InvalidImage();
        }
    }

    private static string? TrimToNull(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();

    /// <summary>One more post than the page, to tell whether more follow.</summary>
    private async Task<List<RankedPost>> RankTopAsync(
        SparksDbContext context, TopPostsQuery query, long? viewerId, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var since = now - TimeSpan.FromDays(query.Days);
        var inWindow = context.Posts.AsNoTracking().Where(post => post.CreatedAt >= since && post.CreatedAt <= now);
        var posts = Filter(inWindow, query.Kind, query.Pictures, q: null);
        if (query.Following)
        {
            posts = FromFollowed(posts, viewerId);
        }

        if (query.Cursor is not null)
        {
            var key = OpaqueCursor.Decode(query.Cursor, partCount: 2);
            var (likes, id) = (key[0], key[1]);
            posts = posts.Where(post => post.Likes.Count < likes || (post.Likes.Count == likes && post.Id < id));
        }

        return await posts
            .OrderByDescending(post => post.Likes.Count)
            .ThenByDescending(post => post.Id)
            .Take(query.Limit + 1)
            .Select(post => new RankedPost(post.Id, post.Likes.Count))
            .ToListAsync(ct);
    }

    private static string TopRankingKey(TopPostsQuery query) =>
        $"posts:top:{query.Days}:{string.Join(',', query.Kind.Distinct().Order())}:{query.Pictures}:{query.Limit}";

    private sealed record RankedPost(long Id, int LikeCount);

    private static IQueryable<PostEntity> Filter(IQueryable<PostEntity> posts, SparkKind[] kinds, bool pictures, string? q)
    {
        if (kinds.Length > 0)
        {
            posts = posts.Where(post => kinds.Contains(post.Kind));
        }

        if (pictures)
        {
            posts = posts.Where(post => post.ImageKey != null);
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            // Case-insensitive through the column collation. A substring match scans the table.
            var text = q.Trim();
            posts = posts.Where(post =>
                post.Body.Contains(text)
                || post.Author.Username.Contains(text)
                || post.Author.DisplayName.Contains(text));
        }

        return posts;
    }

    /// <summary>The viewer's own posts are in it too.</summary>
    private IQueryable<PostEntity> FromFollowed(IQueryable<PostEntity> posts, long? viewerId)
    {
        if (viewerId is not { } me)
        {
            throw PostErrors.SignInForFollowing();
        }

        return posts.Where(post =>
            post.AuthorId == me || db.Follows.Any(follow => follow.FollowerId == me && follow.FolloweeId == post.AuthorId));
    }

    private async Task<CursorPage<PostResponse>> PageAsync(
        IQueryable<PostEntity> posts, PageRequest page, long? viewerId, CancellationToken ct)
    {
        var fetched = await db.ReadPostsAsync(posts.NewestFirst(page), viewerId, ct);
        return CursorPage.From(fetched, page.Limit, post => [post.Id]);
    }

    private async Task<ApiException> RefusalAsync(long postId, CancellationToken ct) =>
        await db.Posts.AnyAsync(post => post.Id == postId, ct)
            ? PostErrors.NotYourPost()
            : PostErrors.PostNotFound();

    private async Task<LikeState> LikeStateAsync(long postId, long userId, CancellationToken ct) =>
        await db.Posts
            .Where(post => post.Id == postId)
            .Select(post => new LikeState(post.Likes.Any(like => like.UserId == userId), post.Likes.Count))
            .SingleOrDefaultAsync(ct)
        ?? throw PostErrors.PostNotFound();
}
