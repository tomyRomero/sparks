using Microsoft.EntityFrameworkCore;
using Sparks.Api.Activity.Models;
using Sparks.Api.Common;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Models;
using Sparks.Api.Posts.Services;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Activity.Services;

/// <summary>
/// Activity has no table of its own. It's read from the likes, comments and follows, and an unlike takes its item
/// away. Unread means newer than the one time kept for each member.
/// </summary>
public sealed class ActivityService(SparksDbContext db, TimeProvider time)
{
    /// <summary>More than fits in the two lines shown. The page cuts it and marks where.</summary>
    private const int ExcerptLength = 280;

    private const int ActorsShown = 3;

    /// <summary>Follows fold by UTC day, counted from here.</summary>
    private static readonly DateTime FollowDayZero = new(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public async Task<CursorPage<ActivityItem>> GetAsync(long userId, ActivityQuery query, CancellationToken ct)
    {
        var groups = Rows(userId, query.Filter)
            .GroupBy(row => new { row.Kind, row.SubjectId, row.PostId, row.CommentId })
            .Select(group => new ActivityGroup
            {
                Kind = group.Key.Kind,
                SubjectId = group.Key.SubjectId,
                PostId = group.Key.PostId,
                CommentId = group.Key.CommentId,
                At = group.Max(row => row.At),
                Count = group.Count(),
            });

        if (query.Cursor is not null)
        {
            var key = OpaqueCursor.Decode(query.Cursor, partCount: 3);
            var (at, kind, subjectId) = (OpaqueCursor.ToTime(key[0]), (int)key[1], key[2]);
            groups = groups.Where(group =>
                group.At < at
                || (group.At == at && (group.Kind > kind || (group.Kind == kind && group.SubjectId < subjectId))));
        }

        var fetched = await groups
            .OrderByDescending(group => group.At)
            .ThenBy(group => group.Kind)
            .ThenByDescending(group => group.SubjectId)
            .Take(query.Limit + 1)
            .ToListAsync(ct);

        var page = CursorPage.From(fetched, query.Limit, group => [group.At.Ticks, group.Kind, group.SubjectId]);
        return new CursorPage<ActivityItem>(await DescribeAsync(userId, page.Items, ct), page.NextCursor);
    }

    public async Task<int> CountUnreadAsync(long userId, CancellationToken ct)
    {
        var rows = Rows(userId, filter: null);
        if (await ReadAtAsync(userId, ct) is { } readAt)
        {
            rows = rows.Where(row => row.At > readAt);
        }

        return await rows.CountAsync(ct);
    }

    public async Task MarkReadAsync(long userId, DateTimeOffset upTo, CancellationToken ct)
    {
        // Never past now (a fast client clock) and never backwards (a stale tab).
        var now = time.GetUtcNow();
        DateTime? readAt = (upTo < now ? upTo : now).UtcDateTime;
        await db.Users
            .Where(user => user.Id == userId && (user.ActivityReadAt == null || user.ActivityReadAt < readAt))
            .ExecuteUpdateAsync(set => set.SetProperty(user => user.ActivityReadAt, readAt), ct);
    }

    private IQueryable<ActivityRow> Rows(long userId, ActivityFilter? filter)
    {
        var rows = AllRows(userId);
        return filter switch
        {
            ActivityFilter.Likes => rows.Where(row =>
                row.Kind == (int)ActivityKind.PostLike || row.Kind == (int)ActivityKind.CommentLike),
            ActivityFilter.Comments => rows.Where(row => row.Kind == (int)ActivityKind.Comment),
            ActivityFilter.Replies => rows.Where(row => row.Kind == (int)ActivityKind.Reply),
            ActivityFilter.Follows => rows.Where(row => row.Kind == (int)ActivityKind.Follow),
            _ => rows,
        };
    }

    private IQueryable<ActivityRow> AllRows(long userId)
    {
        var postLikes = db.PostLikes
            .Where(like => like.Post.AuthorId == userId && like.UserId != userId)
            .Select(like => new ActivityRow
            {
                Kind = (int)ActivityKind.PostLike,
                At = like.CreatedAt,
                SubjectId = like.PostId,
                ActorId = like.UserId,
                PostId = like.PostId,
                CommentId = null,
            });

        var commentLikes = db.CommentLikes
            .Where(like => like.Comment.AuthorId == userId && like.UserId != userId)
            .Select(like => new ActivityRow
            {
                Kind = (int)ActivityKind.CommentLike,
                At = like.CreatedAt,
                SubjectId = like.CommentId,
                ActorId = like.UserId,
                PostId = like.Comment.PostId,
                CommentId = like.CommentId,
            });

        // A reply to the member's comment is a reply even on their own post. An OR instead of two queries would keep
        // both from seeking their index.
        var replies = db.Comments
            .Where(comment => comment.AuthorId != userId
                && comment.ParentComment != null && comment.ParentComment.AuthorId == userId)
            .Select(comment => new ActivityRow
            {
                Kind = (int)ActivityKind.Reply,
                At = comment.CreatedAt,
                SubjectId = comment.Id,
                ActorId = comment.AuthorId,
                PostId = comment.PostId,
                CommentId = comment.Id,
            });

        var comments = db.Comments
            .Where(comment => comment.AuthorId != userId
                && comment.Post.AuthorId == userId
                && (comment.ParentComment == null || comment.ParentComment.AuthorId != userId))
            .Select(comment => new ActivityRow
            {
                Kind = (int)ActivityKind.Comment,
                At = comment.CreatedAt,
                SubjectId = comment.Id,
                ActorId = comment.AuthorId,
                PostId = comment.PostId,
                CommentId = comment.Id,
            });

        // One item for each day's new followers. The day stands in as the subject.
        var follows = db.Follows
            .Where(follow => follow.FolloweeId == userId)
            .Select(follow => new ActivityRow
            {
                Kind = (int)ActivityKind.Follow,
                At = follow.CreatedAt,
                SubjectId = EF.Functions.DateDiffDay(FollowDayZero, follow.CreatedAt),
                ActorId = follow.FollowerId,
                PostId = null,
                CommentId = null,
            });

        return postLikes.Concat(commentLikes).Concat(replies).Concat(comments).Concat(follows);
    }

    /// <summary>Something deleted since the page was read is left out.</summary>
    private async Task<List<ActivityItem>> DescribeAsync(
        long userId, IReadOnlyList<ActivityGroup> groups, CancellationToken ct)
    {
        if (groups.Count == 0)
        {
            return [];
        }

        var readAt = await ReadAtAsync(userId, ct);

        var subjectIds = groups.Select(group => group.SubjectId).Distinct().ToList();
        var rows = AllRows(userId).Where(row => subjectIds.Contains(row.SubjectId));
        // Each item asks for its own, because EF Core can't take the first few of a group here.
        var latest = await rows
            .Select(row => new { row.Kind, row.SubjectId })
            .Distinct()
            .SelectMany(item => rows
                .Where(row => row.Kind == item.Kind && row.SubjectId == item.SubjectId)
                .OrderByDescending(row => row.At)
                .ThenByDescending(row => row.ActorId)
                .Take(ActorsShown))
            .OrderByDescending(row => row.At)
            .ThenByDescending(row => row.ActorId)
            .ToListAsync(ct);
        var actorIdsByGroup = latest.ToLookup(row => (row.Kind, row.SubjectId), row => row.ActorId);

        var actorIds = latest.Select(row => row.ActorId).Distinct().ToList();
        var postIds = groups.Select(group => group.PostId).OfType<long>().Distinct().ToList();
        var commentIds = groups
            .Where(group => group.CommentId is not null)
            .Select(group => group.CommentId!.Value)
            .Distinct()
            .ToList();

        var actors = await db.Users
            .Where(user => actorIds.Contains(user.Id))
            .Select(user => new UserSummary(user.Id, user.Username, user.DisplayName, FileUrls.Of(user.AvatarKey)))
            .ToDictionaryAsync(user => user.Id, ct);

        var posts = await db.ReadSharedAsync(postIds, ct);

        // Translates to SUBSTRING, which doesn't throw on shorter text.
        var commentExcerpts = await db.Comments
            .Where(comment => commentIds.Contains(comment.Id))
            .Select(comment => new { comment.Id, Excerpt = Excerpt.Of(comment.Body.Substring(0, ExcerptLength)) })
            .ToDictionaryAsync(comment => comment.Id, comment => comment.Excerpt, ct);

        var items = new List<ActivityItem>(groups.Count);
        foreach (var group in groups)
        {
            var follow = group.Kind == (int)ActivityKind.Follow;
            var post = group.PostId is { } postId ? posts.GetValueOrDefault(postId) : null;
            var excerpt = group.CommentId is { } commentId
                ? commentExcerpts.GetValueOrDefault(commentId)
                : post?.Body;
            var known = actorIdsByGroup[(group.Kind, group.SubjectId)]
                .Select(id => actors.GetValueOrDefault(id))
                .OfType<UserSummary>()
                .ToList();
            if (known.Count > 0 && (follow || excerpt is not null))
            {
                items.Add(new ActivityItem(
                    (ActivityKind)group.Kind,
                    group.At,
                    known,
                    group.Count,
                    group.PostId,
                    post,
                    group.CommentId,
                    excerpt,
                    readAt is null || group.At > readAt));
            }
        }

        return items;
    }

    private Task<DateTime?> ReadAtAsync(long userId, CancellationToken ct) =>
        db.Users.Where(user => user.Id == userId).Select(user => user.ActivityReadAt).SingleOrDefaultAsync(ct);
}

/// <summary>Keys and times only. A union needs the same columns from every source.</summary>
internal sealed class ActivityRow
{
    public int Kind { get; init; }
    public DateTime At { get; init; }
    public long SubjectId { get; init; }
    public long ActorId { get; init; }
    public long? PostId { get; init; }
    public long? CommentId { get; init; }
}

internal sealed class ActivityGroup
{
    public int Kind { get; init; }
    public long SubjectId { get; init; }
    public long? PostId { get; init; }
    public long? CommentId { get; init; }
    public DateTime At { get; init; }
    public int Count { get; init; }
}
