using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Sparks.Api.Auth.Data;
using Sparks.Api.Auth.Models;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Errors;
using Sparks.Api.Seeding;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Auth.Services;

/// <summary>Every failed sign-in looks the same. A difference would tell which accounts exist.</summary>
public sealed class AuthService(
    SparksDbContext db,
    TokenService tokens,
    AccountLockout lockout,
    EndedSessions endedSessions,
    DemoAccount demo,
    IMemoryCache cache,
    IOptions<JwtOptions> jwtOptions,
    TimeProvider time,
    ILogger<AuthService> logger)
{
    private static readonly TimeSpan ActiveAnswerLifetime = TimeSpan.FromMinutes(1);

    private readonly JwtOptions _jwt = jwtOptions.Value;

    public async Task<bool> IsUsernameFreeAsync(string username, CancellationToken ct) =>
        !await db.Users.AnyAsync(user => user.Username == username, ct);

    public Task<UserEntity?> FindAccountAsync(long userId, CancellationToken ct) =>
        db.Users.AsNoTracking().SingleOrDefaultAsync(user => user.Id == userId, ct);

    public async Task<SignedIn> SignUpAsync(SignupRequest request, ClientInfo client, CancellationToken ct)
    {
        var username = request.Username.Trim();
        var email = request.Email.Trim();

        // Whoever had the demo's address would be its member once it opens.
        if (email.EndsWith(DemoSeeder.EmailDomain, StringComparison.OrdinalIgnoreCase))
        {
            throw AuthErrors.EmailTaken();
        }

        // Checked first for a clear message. The unique indexes still settle a race.
        var taken = await db.Users
            .Where(user => user.Username == username || user.Email == email)
            .Select(user => new { user.Username, user.Email })
            .FirstOrDefaultAsync(ct);
        if (taken is not null)
        {
            throw string.Equals(taken.Username, username, StringComparison.OrdinalIgnoreCase)
                ? AuthErrors.UsernameTaken()
                : AuthErrors.EmailTaken();
        }

        var now = time.GetUtcNow().UtcDateTime;
        var account = new UserEntity
        {
            Username = username,
            Email = email,
            DisplayName = request.DisplayName.Trim(),
            PasswordHash = Passwords.Hash(request.Password),
            CreatedAt = now,
        };

        try
        {
            var signedIn = await StartSessionAsync(account, client, ct);
            logger.LogInformation("Account {UserId} created", account.Id);
            return signedIn;
        }
        catch (DbUpdateException ex) when (ex.IsUniqueViolation())
        {
            throw ex.InnerException!.Message.Contains("username", StringComparison.OrdinalIgnoreCase)
                ? AuthErrors.UsernameTaken()
                : AuthErrors.EmailTaken();
        }
    }

    public async Task<SignedIn> SignInAsync(LoginRequest request, ClientInfo client, CancellationToken ct)
    {
        var identifier = request.Identifier.Trim();

        // Matches one account at most, because usernames can't contain "@".
        var account = await db.Users
            .SingleOrDefaultAsync(user => user.Email == identifier || user.Username == identifier, ct);

        // As the account spells it, since the database matches more than one spelling. Unknown names lock too, or a
        // lock would prove that the account exists.
        var name = account is null ? identifier : identifier.Contains('@') ? account.Email : account.Username;
        CheckPassword(request.Password, account?.PasswordHash, name, client, AuthErrors.InvalidCredentials);
        return await StartSessionAsync(account!, client, ct);
    }

    /// <summary>
    /// For what a signed-in device alone may not do. Wrong guesses here lock the account as they do at sign-in.
    /// </summary>
    public async Task ConfirmPasswordAsync(long userId, string password, ClientInfo client, CancellationToken ct)
    {
        var account = await FindAccountAsync(userId, ct) ?? throw AuthErrors.NotSignedIn();
        CheckPassword(password, account.PasswordHash, account.Username, client, AuthErrors.WrongPassword);
    }

    public async Task<bool> HasDemoAsync(CancellationToken ct) =>
        await demo.FindAsync(ct) is not null;

    public async Task<SignedIn> SignInToDemoAsync(ClientInfo client, CancellationToken ct) =>
        await StartSessionAsync(await demo.FindAsync(ct) ?? throw AuthErrors.NoDemo(), client, ct);

    /// <summary>
    /// The database's answer is kept for a minute, because every request asks. A session this instance ended counts as
    /// ended at once.
    /// </summary>
    public async Task<bool> IsActiveAsync(long sessionId, CancellationToken ct)
    {
        if (endedSessions.Contains(sessionId))
        {
            return false;
        }

        var key = $"session:{sessionId}";
        if (!cache.TryGetValue(key, out bool active))
        {
            active = await db.Sessions.AnyAsync(session => session.Id == sessionId && session.RevokedAt == null, ct);
            cache.Set(key, active, ActiveAnswerLifetime);
        }

        return active;
    }

    /// <summary>
    /// A token that was just rotated lost a race with another tab, or with a page's data calls. It gets an access
    /// token, and the refresh cookie the winner set stays.
    /// </summary>
    public async Task<SignedIn> RefreshAsync(string refreshToken, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var hash = TokenService.Hash(refreshToken);
        var tokenWithSession = db.RefreshTokens.AsNoTracking()
            .Include(token => token.Session).ThenInclude(session => session.User)
            .Where(token => token.TokenHash == hash);
        var stored = await tokenWithSession.SingleOrDefaultAsync(ct);

        if (stored is null || stored.ExpiresAt <= now)
        {
            throw AuthErrors.SessionExpired();
        }

        if (stored.Session.RevokedAt is null && !JustRotated(stored, now))
        {
            if (await RotateAsync(stored, now, ct) is { } rotated)
            {
                return rotated;
            }

            // Another request got there first.
            stored = await tokenWithSession.SingleAsync(ct);
        }

        if (stored.Session.RevokedAt is not null)
        {
            throw AuthErrors.SessionExpired();
        }

        if (JustRotated(stored, now))
        {
            var user = stored.Session.User;
            return new SignedIn(user, tokens.CreateAccessToken(user, stored.SessionId), RefreshToken: null);
        }

        await EndReplayedAsync(stored.Session, ct);
        throw AuthErrors.SessionExpired();
    }

    /// <summary>Signing out always succeeds. An unknown or already revoked token is ignored.</summary>
    public Task SignOutAsync(string refreshToken, CancellationToken ct)
    {
        var hash = TokenService.Hash(refreshToken);
        return EndAsync(db.Sessions.Where(session => session.RefreshTokens.Any(token => token.TokenHash == hash)), ct);
    }

    private void CheckPassword(
        string password, string? hash, string name, ClientInfo client, Func<ApiException> refusal)
    {
        var lockoutKey = AccountLockout.Key(name, client.IpAddress);
        if (lockout.Check(lockoutKey) is { } locked)
        {
            throw AuthErrors.AccountLocked(locked);
        }

        if (!Passwords.Verify(password, hash))
        {
            // Never log the name. It's personal data, and sometimes a mistyped password.
            logger.LogWarning("Wrong password");
            throw lockout.RecordFailure(lockoutKey) is { } nowLocked ? AuthErrors.AccountLocked(nowLocked) : refusal();
        }

        lockout.Clear(lockoutKey);
    }

    private bool JustRotated(RefreshTokenEntity token, DateTime now) =>
        now - token.RevokedAt < _jwt.RotationGracePeriod;

    /// <summary>
    /// A token rotated before gets a new successor if the last was never used, since the reply carrying it was lost.
    /// Null when it has been used by now.
    /// </summary>
    private Task<SignedIn?> RotateAsync(RefreshTokenEntity stored, DateTime now, CancellationToken ct) =>
        db.InTransactionAsync(
            async () =>
            {
                // Of several requests with the same token, only the first finds it unrevoked.
                var unused = stored.RevokedAt is null ? stored.Id : stored.ReplacedById;
                var claimed = await db.RefreshTokens
                    .Where(token => token.Id == unused && token.RevokedAt == null)
                    .ExecuteUpdateAsync(set => set.SetProperty(token => token.RevokedAt, now), ct);
                if (claimed == 0)
                {
                    return null;
                }

                var (rawToken, successorHash) = TokenService.CreateOpaqueToken();
                var successor = new RefreshTokenEntity
                {
                    SessionId = stored.SessionId,
                    TokenHash = successorHash,
                    CreatedAt = now,
                    ExpiresAt = now + _jwt.RefreshTokenLifetime,
                };
                db.RefreshTokens.Add(successor);
                await db.SaveChangesAsync(ct);
                await db.RefreshTokens
                    .Where(token => token.Id == stored.Id)
                    .ExecuteUpdateAsync(
                        set => set
                            .SetProperty(token => token.RevokedAt, now)
                            .SetProperty(token => token.ReplacedById, successor.Id),
                        ct);
                await db.Sessions
                    .Where(session => session.Id == stored.SessionId)
                    .ExecuteUpdateAsync(set => set.SetProperty(session => session.LastSeenAt, now), ct);

                var user = stored.Session.User;
                return new SignedIn(user, tokens.CreateAccessToken(user, stored.SessionId), rawToken);
            },
            ct);

    /// <summary>
    /// A token that comes back after its successor was used has been copied. On the shared demo account only that
    /// visitor's session ends.
    /// </summary>
    private async Task EndReplayedAsync(SessionEntity session, CancellationToken ct)
    {
        logger.LogWarning(
            "Refresh token reuse detected in session {SessionId} of user {UserId}", session.Id, session.UserId);
        var shared = (await demo.FindAsync(ct))?.Id == session.UserId;
        await EndAsync(
            shared
                ? db.Sessions.Where(replayed => replayed.Id == session.Id)
                : db.Sessions.Where(any => any.UserId == session.UserId),
            ct);
    }

    /// <summary>
    /// Deletes what can't sign anyone in any more. A used token of a session still open stays until it expires, since
    /// its return is how a stolen one shows.
    /// </summary>
    public async Task PurgeAsync(CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        await db.RefreshTokens.Where(token => token.ExpiresAt <= now).ExecuteDeleteAsync(ct);
        await db.Sessions
            .Where(session => session.RevokedAt != null || !session.RefreshTokens.Any())
            .ExecuteDeleteAsync(ct);
        await db.PasswordResetTokens
            .Where(token => token.UsedAt != null || token.ExpiresAt <= now)
            .ExecuteDeleteAsync(ct);
    }

    /// <summary>Signs those devices out at once and closes their live connections.</summary>
    public async Task EndAsync(IQueryable<SessionEntity> sessions, CancellationToken ct) =>
        endedSessions.Add(await RevokeAsync(sessions, ct));

    /// <summary>
    /// <see cref="EndAsync"/> for use in a transaction, whose caller passes the ids to <see cref="EndedSessions"/>
    /// after the commit.
    /// </summary>
    public async Task<List<long>> RevokeAsync(IQueryable<SessionEntity> sessions, CancellationToken ct)
    {
        var ids = await sessions
            .Where(session => session.RevokedAt == null)
            .Select(session => session.Id)
            .ToListAsync(ct);
        if (ids.Count == 0)
        {
            return ids;
        }

        var now = time.GetUtcNow().UtcDateTime;
        await db.Sessions
            .Where(session => ids.Contains(session.Id))
            .ExecuteUpdateAsync(set => set.SetProperty(session => session.RevokedAt, now), ct);
        await db.RefreshTokens
            .Where(token => ids.Contains(token.SessionId) && token.RevokedAt == null)
            .ExecuteUpdateAsync(set => set.SetProperty(token => token.RevokedAt, now), CancellationToken.None);
        logger.LogInformation("Ended sessions {SessionIds}", ids);
        return ids;
    }

    private async Task<SignedIn> StartSessionAsync(UserEntity account, ClientInfo client, CancellationToken ct)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var (rawToken, hash) = TokenService.CreateOpaqueToken();
        var session = new SessionEntity
        {
            User = account,
            UserAgent = client.UserAgent,
            CreatedAt = now,
            LastSeenAt = now,
        };
        session.RefreshTokens.Add(new RefreshTokenEntity
        {
            TokenHash = hash,
            CreatedAt = now,
            ExpiresAt = now + _jwt.RefreshTokenLifetime,
        });
        db.Sessions.Add(session);
        await db.SaveChangesAsync(ct);

        return new SignedIn(account, tokens.CreateAccessToken(account, session.Id), rawToken);
    }
}

/// <summary>No refresh token when a refresh lost a race.</summary>
public sealed record SignedIn(UserEntity User, string AccessToken, string? RefreshToken);

public sealed record ClientInfo(string? IpAddress, string? UserAgent)
{
    public static ClientInfo From(HttpContext context)
    {
        var userAgent = context.Request.Headers.UserAgent.ToString();
        return new ClientInfo(
            context.Connection.RemoteIpAddress?.ToString(),
            string.IsNullOrEmpty(userAgent)
                ? null
                : userAgent[..Math.Min(userAgent.Length, SessionEntityConfiguration.UserAgentMaxLength)]);
    }
}
