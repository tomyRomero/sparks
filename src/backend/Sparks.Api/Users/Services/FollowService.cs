using Microsoft.EntityFrameworkCore;
using Sparks.Api.Activity.Services;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Models;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Data;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Users.Services;

public sealed class FollowService(
    SparksDbContext db, TimeProvider time, DemoAccount demo, ActivityNotifier activity)
{
    public async Task<FollowState> FollowAsync(long followerId, string username, CancellationToken ct)
    {
        var followeeId = await db.Users.IdOfAsync(username, ct);
        if (followeeId == followerId)
        {
            throw UserErrors.CannotFollowYourself();
        }

        if (!await db.Follows.AnyAsync(follow => follow.FollowerId == followerId && follow.FolloweeId == followeeId, ct))
        {
            db.Follows.Add(new FollowEntity
            {
                FollowerId = followerId,
                FolloweeId = followeeId,
                CreatedAt = time.GetUtcNow().UtcDateTime,
            });
            try
            {
                await db.SaveChangesAsync(ct);
                await activity.FollowedAsync(followerId, followeeId);
            }
            catch (DbUpdateException ex) when (ex.IsUniqueViolation())
            {
                // A concurrent request followed first. The outcome is the same.
            }
            catch (DbUpdateException ex) when (ex.IsForeignKeyViolation())
            {
                // The account was deleted since the lookup.
                throw UserErrors.UserNotFound();
            }
        }

        return await StateAsync(followerId, followeeId, ct);
    }

    public async Task<FollowState> UnfollowAsync(long followerId, string username, CancellationToken ct)
    {
        var followeeId = await db.Users.IdOfAsync(username, ct);
        var theirs = db.Follows.Where(follow => follow.FollowerId == followerId && follow.FolloweeId == followeeId);
        await demo.KeepSeededAsync(followerId, theirs.Select(follow => follow.CreatedAt), ct);
        await theirs.ExecuteDeleteAsync(ct);
        return await StateAsync(followerId, followeeId, ct);
    }

    public async Task<CursorPage<MemberResponse>> GetFollowersAsync(
        string username, PageRequest page, long? viewerId, CancellationToken ct)
    {
        var userId = await db.Users.IdOfAsync(username, ct);
        var followers = db.Follows.AsNoTracking()
            .Where(follow => follow.FolloweeId == userId)
            .Select(follow => new FollowRow { At = follow.CreatedAt, Member = follow.Follower });
        return await PageAsync(followers, page, viewerId, ct);
    }

    public async Task<CursorPage<MemberResponse>> GetFollowingAsync(
        string username, PageRequest page, long? viewerId, CancellationToken ct)
    {
        var userId = await db.Users.IdOfAsync(username, ct);
        var followed = db.Follows.AsNoTracking()
            .Where(follow => follow.FollowerId == userId)
            .Select(follow => new FollowRow { At = follow.CreatedAt, Member = follow.Followee });
        return await PageAsync(followed, page, viewerId, ct);
    }

    /// <summary>The most followed first, then those whose sparks are liked most.</summary>
    public async Task<IReadOnlyList<MemberResponse>> SuggestAsync(long viewerId, int limit, CancellationToken ct) =>
        await db.Users.AsNoTracking()
            .Where(user => user.Id != viewerId
                && db.Posts.Any(post => post.AuthorId == user.Id)
                && !db.Follows.Any(follow => follow.FollowerId == viewerId && follow.FolloweeId == user.Id))
            .OrderByDescending(user => db.Follows.Count(follow => follow.FolloweeId == user.Id))
            .ThenByDescending(user => db.PostLikes.Count(like => like.Post.AuthorId == user.Id))
            .ThenByDescending(user => user.Id)
            .Take(limit)
            .Select(user => new MemberResponse(
                user.Id, user.Username, user.DisplayName, FileUrls.Of(user.AvatarKey), user.Bio, FollowedByMe: false))
            .ToListAsync(ct);

    /// <summary>The cursor holds the time and the member's id, as follows have no id of their own.</summary>
    private async Task<CursorPage<MemberResponse>> PageAsync(
        IQueryable<FollowRow> rows, PageRequest page, long? viewerId, CancellationToken ct)
    {
        if (page.Cursor is not null)
        {
            var key = OpaqueCursor.Decode(page.Cursor, partCount: 2);
            var (at, id) = (OpaqueCursor.ToTime(key[0]), key[1]);
            rows = rows.Where(row => row.At < at || (row.At == at && row.Member.Id < id));
        }

        var fetched = await rows
            .OrderByDescending(row => row.At)
            .ThenByDescending(row => row.Member.Id)
            .Take(page.Limit + 1)
            .Select(row => new
            {
                row.At,
                Member = new MemberResponse(
                    row.Member.Id,
                    row.Member.Username,
                    row.Member.DisplayName,
                    FileUrls.Of(row.Member.AvatarKey),
                    row.Member.Bio,
                    viewerId != null && db.Follows.Any(follow => follow.FollowerId == viewerId && follow.FolloweeId == row.Member.Id)),
            })
            .ToListAsync(ct);

        var result = CursorPage.From(fetched, page.Limit, row => [row.At.Ticks, row.Member.Id]);
        return new CursorPage<MemberResponse>([.. result.Items.Select(row => row.Member)], result.NextCursor);
    }

    private async Task<FollowState> StateAsync(long followerId, long followeeId, CancellationToken ct) =>
        await db.Users
            .Where(user => user.Id == followeeId)
            .Select(user => new FollowState(
                db.Follows.Any(follow => follow.FollowerId == followerId && follow.FolloweeId == user.Id),
                db.Follows.Count(follow => follow.FolloweeId == user.Id)))
            .SingleOrDefaultAsync(ct)
        ?? throw UserErrors.UserNotFound();
}

internal sealed class FollowRow
{
    public DateTime At { get; init; }
    public UserEntity Member { get; init; } = null!;
}
