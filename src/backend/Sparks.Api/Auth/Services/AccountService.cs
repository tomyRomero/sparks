using Microsoft.EntityFrameworkCore;
using Sparks.Api.Auth.Data;
using Sparks.Api.Auth.Models;
using Sparks.Api.Common.Data;
using Sparks.Api.Posts.Services;
using Sparks.Api.Storage.Services;

namespace Sparks.Api.Auth.Services;

public sealed class AccountService(
    SparksDbContext db,
    AuthService auth,
    EndedSessions endedSessions,
    DemoAccount demo,
    CommentService comments,
    UploadRegister uploads,
    TimeProvider time,
    ILogger<AccountService> logger)
{
    public async Task ChangePasswordAsync(
        long userId, long sessionId, ChangePasswordRequest request, ClientInfo client, CancellationToken ct)
    {
        await demo.KeepAccountAsync(userId, ct);
        await auth.ConfirmPasswordAsync(userId, request.CurrentPassword, client, ct);

        // BCrypt is slow. Inside the transaction it would keep the member's row locked.
        var passwordHash = Passwords.Hash(request.NewPassword);
        List<long> ended = [];
        await db.InTransactionAsync(
            async () =>
            {
                await db.PasswordResetTokens.Where(token => token.UserId == userId).ExecuteDeleteAsync(ct);
                await db.Users
                    .Where(user => user.Id == userId)
                    .ExecuteUpdateAsync(set => set.SetProperty(user => user.PasswordHash, passwordHash), ct);
                ended.AddRange(await auth.RevokeAsync(OtherSessions(userId, sessionId), ct));
            },
            ct);
        endedSessions.Add(ended);
        logger.LogInformation("Password changed for user {UserId}; other sessions and reset links ended", userId);
    }

    /// <summary>The devices the member is still signed in on, the one asking first and then the last used.</summary>
    public async Task<List<SessionResponse>> GetSessionsAsync(long userId, long sessionId, CancellationToken ct)
    {
        await demo.KeepAccountAsync(userId, ct);
        var now = time.GetUtcNow().UtcDateTime;
        return await db.Sessions.AsNoTracking()
            .Where(session => session.UserId == userId
                && session.RevokedAt == null
                && session.RefreshTokens.Any(token => token.RevokedAt == null && token.ExpiresAt > now))
            .OrderByDescending(session => session.Id == sessionId)
            .ThenByDescending(session => session.LastSeenAt)
            .Select(session => new SessionResponse(
                session.Id, session.UserAgent, session.LastSeenAt, session.Id == sessionId))
            .ToListAsync(ct);
    }

    public async Task EndSessionAsync(long userId, long sessionId, CancellationToken ct)
    {
        await demo.KeepAccountAsync(userId, ct);
        await auth.EndAsync(db.Sessions.Where(session => session.UserId == userId && session.Id == sessionId), ct);
    }

    public async Task EndOtherSessionsAsync(long userId, long sessionId, CancellationToken ct)
    {
        await demo.KeepAccountAsync(userId, ct);
        await auth.EndAsync(OtherSessions(userId, sessionId), ct);
    }

    public async Task DeleteAsync(long userId, string password, ClientInfo client, CancellationToken ct)
    {
        await demo.KeepAccountAsync(userId, ct);
        await auth.ConfirmPasswordAsync(userId, password, client, ct);
        List<long> ended = [];
        var pictures = await db.InTransactionAsync(
            async () =>
            {
                // First, because it locks the member's row: what they're writing on another device waits, then fails.
                await db.Users
                    .Where(user => user.Id == userId)
                    .ExecuteUpdateAsync(set => set.SetProperty(user => user.AvatarKey, (string?)null), ct);

                await db.Follows
                    .Where(follow => follow.FollowerId == userId || follow.FolloweeId == userId)
                    .ExecuteDeleteAsync(ct);
                await db.PostLikes.Where(like => like.UserId == userId).ExecuteDeleteAsync(ct);
                await db.CommentLikes.Where(like => like.UserId == userId).ExecuteDeleteAsync(ct);
                await comments.DeleteThreadsAsync(userId, commentId: null, ct);
                await db.Posts.Where(post => post.AuthorId == userId).ExecuteDeleteAsync(ct);
                await db.Conversations
                    .Where(conversation => conversation.UserAId == userId || conversation.UserBId == userId)
                    .ExecuteDeleteAsync(ct);
                await db.PasswordResetTokens.Where(token => token.UserId == userId).ExecuteDeleteAsync(ct);
                await db.AiUsage.Where(usage => usage.MemberId == userId).ExecuteDeleteAsync(ct);
                var sessions = db.Sessions.Where(session => session.UserId == userId);
                ended.AddRange(await sessions.Select(session => session.Id).ToListAsync(ct));
                await sessions.ExecuteDeleteAsync(ct);
                await db.Users.Where(user => user.Id == userId).ExecuteDeleteAsync(ct);
                return await uploads.ReleaseAllAsync(userId, ct);
            },
            ct);

        endedSessions.Add(ended);
        logger.LogInformation("Account {UserId} deleted", userId);
        foreach (var picture in pictures)
        {
            await uploads.RemoveUnusedAsync(picture);
        }
    }

    private IQueryable<SessionEntity> OtherSessions(long userId, long sessionId) =>
        db.Sessions.Where(session => session.UserId == userId && session.Id != sessionId);
}
