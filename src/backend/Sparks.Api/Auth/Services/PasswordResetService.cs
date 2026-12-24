using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Sparks.Api.Auth.Data;
using Sparks.Api.Common;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Email;

namespace Sparks.Api.Auth.Services;

/// <summary>A reset ends every session, in case someone else was signed in.</summary>
public sealed class PasswordResetService(
    SparksDbContext db,
    AuthService auth,
    EndedSessions endedSessions,
    AccountLockout lockout,
    IEmailSender email,
    IOptions<FrontendOptions> frontend,
    TimeProvider time,
    ILogger<PasswordResetService> logger)
{
    private static readonly TimeSpan LinkLifetime = TimeSpan.FromHours(1);

    /// <summary>Ends the same with or without an account, and the caller's answer must not tell which.</summary>
    public async Task RequestResetAsync(string emailAddress, CancellationToken ct)
    {
        var address = emailAddress.Trim();
        var user = await db.Users.SingleOrDefaultAsync(user => user.Email == address, ct);
        if (user is null)
        {
            logger.LogInformation("Password reset requested for an address with no account");
            return;
        }

        var now = time.GetUtcNow().UtcDateTime;

        // Only the newest link works.
        await db.PasswordResetTokens
            .Where(token => token.UserId == user.Id && token.UsedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(token => token.UsedAt, now), ct);

        var (rawToken, hash) = TokenService.CreateOpaqueToken();
        db.PasswordResetTokens.Add(new PasswordResetTokenEntity
        {
            UserId = user.Id,
            TokenHash = hash,
            CreatedAt = now,
            ExpiresAt = now + LinkLifetime,
        });
        await db.SaveChangesAsync(ct);

        var link = $"{frontend.Value.BaseUrl.TrimEnd('/')}/reset-password?token={Uri.EscapeDataString(rawToken)}";
        await email.SendAsync(
            new EmailMessage(
                user.Email,
                "Reset your Sparks password",
                $"""
                Hi {user.DisplayName},

                Someone asked to reset the password for your Sparks account. Follow
                this link within the next hour to choose a new one:

                {link}

                If that wasn’t you, ignore this email. Your password stays the same.
                """),
            ct);

        logger.LogInformation("Password reset link issued for user {UserId}", user.Id);
    }

    public async Task ResetPasswordAsync(string token, string newPassword, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var hash = TokenService.Hash(token);
        var stored = await db.PasswordResetTokens.AsNoTracking()
            .Include(resetToken => resetToken.User)
            .SingleOrDefaultAsync(resetToken => resetToken.TokenHash == hash, ct);
        if (stored is null || stored.UsedAt is not null || stored.ExpiresAt <= now)
        {
            throw AuthErrors.InvalidResetLink();
        }

        // BCrypt takes a while, and no row should be locked meanwhile.
        var passwordHash = Passwords.Hash(newPassword);

        List<long> ended = [];
        await db.InTransactionAsync(
            async () =>
            {
                // Submitted twice at once, a link is claimed only once. A UsedAt equal to now is this request's own
                // claim, from a commit whose answer was lost.
                var claimed = await db.PasswordResetTokens
                    .Where(resetToken => resetToken.Id == stored.Id
                        && (resetToken.UsedAt == null || resetToken.UsedAt == now))
                    .ExecuteUpdateAsync(set => set.SetProperty(resetToken => resetToken.UsedAt, now), ct);
                if (claimed == 0)
                {
                    throw AuthErrors.InvalidResetLink();
                }

                await db.Users
                    .Where(user => user.Id == stored.UserId)
                    .ExecuteUpdateAsync(set => set.SetProperty(user => user.PasswordHash, passwordHash), ct);
                ended.AddRange(
                    await auth.RevokeAsync(db.Sessions.Where(session => session.UserId == stored.UserId), ct));
            },
            ct);
        endedSessions.Add(ended);

        // The lockout message tells people to reset their password.
        lockout.ClearEverywhere(stored.User.Username);
        lockout.ClearEverywhere(stored.User.Email);

        logger.LogInformation("Password reset for user {UserId}; all sessions ended", stored.UserId);
    }
}
