using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Auth.Services;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Models;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Data;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Users.Services;

public sealed class UserService(SparksDbContext db, DemoAccount demo, ImageUploadService images, UploadRegister uploads)
{
    public async Task<ProfileResponse> GetProfileAsync(string username, long? viewerId, CancellationToken ct) =>
        await db.Users.AsNoTracking()
            .Where(user => user.Username == username)
            .Select(ToProfile(viewerId))
            .SingleOrDefaultAsync(ct)
        ?? throw UserErrors.UserNotFound();

    public Task<long> GetIdAsync(string username, CancellationToken ct) => db.Users.IdOfAsync(username, ct);

    public Task<UserSummary> GetSummaryAsync(long userId, CancellationToken ct) =>
        db.Users.AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => new UserSummary(user.Id, user.Username, user.DisplayName, FileUrls.Of(user.AvatarKey)))
            .SingleAsync(ct);

    public async Task<ProfileResponse> UpdateProfileAsync(long userId, UpdateProfileRequest request, CancellationToken ct)
    {
        await demo.KeepProfileAsync(userId, ct);
        var displayName = request.DisplayName.Trim();
        var bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim();
        await db.Users
            .Where(user => user.Id == userId)
            .ExecuteUpdateAsync(set => set
                .SetProperty(user => user.DisplayName, displayName)
                .SetProperty(user => user.Bio, bio), ct);

        return await GetOwnProfileAsync(userId, ct);
    }

    public async Task<ProfileResponse> SetAvatarAsync(long userId, IFormFile file, CancellationToken ct)
    {
        await demo.KeepProfileAsync(userId, ct);
        var key = await images.SaveAsync(file, ImageUse.Avatar, userId, ct);
        return await ReplaceAvatarAsync(userId, key, ct);
    }

    public async Task<ProfileResponse> RemoveAvatarAsync(long userId, CancellationToken ct)
    {
        await demo.KeepProfileAsync(userId, ct);
        return await ReplaceAvatarAsync(userId, key: null, ct);
    }

    /// <summary>The viewer is left out, since this is for finding other people.</summary>
    public async Task<CursorPage<MemberResponse>> SearchAsync(UserSearchQuery query, long? viewerId, CancellationToken ct)
    {
        var fetched = await Matching(query.Q, viewerId)
            .NewestFirst(query)
            .Select(user => new MemberResponse(
                user.Id,
                user.Username,
                user.DisplayName,
                FileUrls.Of(user.AvatarKey),
                user.Bio,
                viewerId != null && db.Follows.Any(follow => follow.FollowerId == viewerId && follow.FolloweeId == user.Id)))
            .ToListAsync(ct);
        return CursorPage.From(fetched, query.Limit, user => [user.Id]);
    }

    public Task<int> CountMatchingAsync(string q, long? viewerId, CancellationToken ct) =>
        Matching(q, viewerId).CountAsync(ct);

    private async Task<ProfileResponse> ReplaceAvatarAsync(long userId, string? key, CancellationToken ct)
    {
        var previous = await db.InTransactionAsync(
            async () =>
            {
                if (key is not null)
                {
                    await uploads.ClaimAsync(key, ct);
                }

                // Two pictures may be set at once. Reading the old key in the same statement finds the one that loses, and
                // it's released too.
                var replaced = (await db.Database
                    .SqlQuery<string?>($"UPDATE users SET avatar_key = {key} OUTPUT deleted.avatar_key AS [Value] WHERE id = {userId}")
                    .ToListAsync(ct)).SingleOrDefault();
                // The new picture itself, when this runs again after a commit whose answer was lost.
                if (replaced is null || replaced == key)
                {
                    return null;
                }

                await uploads.ReleaseAsync(replaced, ct);
                return replaced;
            },
            ct);
        if (previous is not null)
        {
            await uploads.RemoveUnusedAsync(previous);
        }

        return await GetOwnProfileAsync(userId, ct);
    }

    private async Task<ProfileResponse> GetOwnProfileAsync(long userId, CancellationToken ct) =>
        await db.Users.AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(ToProfile(userId))
            .SingleOrDefaultAsync(ct)
        ?? throw UserErrors.UserNotFound();

    private IQueryable<UserEntity> Matching(string? q, long? viewerId)
    {
        var users = db.Users.AsNoTracking();
        if (viewerId is { } self)
        {
            users = users.Where(user => user.Id != self);
        }

        if (!string.IsNullOrWhiteSpace(q))
        {
            var text = q.Trim();
            users = users.Where(user => user.Username.Contains(text) || user.DisplayName.Contains(text));
        }

        return users;
    }

    private Expression<Func<UserEntity, ProfileResponse>> ToProfile(long? viewerId) => user => new ProfileResponse(
        user.Id,
        user.Username,
        user.DisplayName,
        user.Bio,
        FileUrls.Of(user.AvatarKey),
        user.CreatedAt,
        db.Posts.Count(post => post.AuthorId == user.Id),
        db.PostLikes.Count(like => like.Post.AuthorId == user.Id),
        FileUrls.Of(db.Posts
            .Where(post => post.AuthorId == user.Id && post.ImageKey != null)
            .OrderByDescending(post => post.Likes.Count)
            .ThenByDescending(post => post.Id)
            .Select(post => post.ImageKey)
            .FirstOrDefault()),
        db.Follows.Count(follow => follow.FolloweeId == user.Id),
        db.Follows.Count(follow => follow.FollowerId == user.Id),
        viewerId != null && db.Follows.Any(follow => follow.FollowerId == viewerId && follow.FolloweeId == user.Id),
        viewerId != null && db.Follows.Any(follow => follow.FollowerId == user.Id && follow.FolloweeId == viewerId));
}
