using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Sparks.Api.Common.Data;
using Sparks.Api.Common.Errors;
using Sparks.Api.Seeding;
using Sparks.Api.Users.Data;

namespace Sparks.Api.Auth.Services;

/// <summary>
/// The member every demo visitor is signed in as. The Keep methods refuse changes the next visitor would notice, to
/// the profile, the account and what was seeded.
/// </summary>
public sealed class DemoAccount(SparksDbContext db, IOptions<DemoOptions> options)
{
    /// <summary>Null while the demo is closed or not seeded.</summary>
    public async Task<UserEntity?> FindAsync(CancellationToken ct) =>
        // By address too. An ordinary member may have taken the name.
        options.Value.SignIn
            ? await db.Users.SingleOrDefaultAsync(
                user => user.Username == DemoSeeder.MainUsername && user.Email == DemoSeeder.MainEmail, ct)
            : null;

    /// <summary>The same check for a member who is already loaded.</summary>
    public bool Is(UserEntity user) =>
        options.Value.SignIn && user is { Username: DemoSeeder.MainUsername, Email: DemoSeeder.MainEmail };

    /// <summary>Null for anyone but the demo member.</summary>
    public async Task<DateTime?> FindSeedingAsync(long userId, CancellationToken ct) =>
        await FindAsync(ct) is { } member && member.Id == userId ? DemoSeeder.SeededAt(member) : null;

    public async Task KeepProfileAsync(long userId, CancellationToken ct)
    {
        if (await FindSeedingAsync(userId, ct) is not null)
        {
            throw ApiException.Forbidden(
                "DEMO_PROFILE_KEPT",
                "Everyone who tries the demo shares this profile, so it stays as it is. Sign up for one of your own.");
        }
    }

    public async Task KeepAccountAsync(long userId, CancellationToken ct)
    {
        if (await FindSeedingAsync(userId, ct) is not null)
        {
            throw ApiException.Forbidden(
                "DEMO_ACCOUNT_KEPT", "Everyone who tries the demo shares this account, so it can’t be changed or deleted.");
        }
    }

    public async Task KeepSeededAsync(long userId, IQueryable<DateTime> writtenAt, CancellationToken ct)
    {
        if (await FindSeedingAsync(userId, ct) is { } seededAt && await writtenAt.AnyAsync(at => at <= seededAt, ct))
        {
            throw ApiException.Forbidden(
                "DEMO_CONTENT_KEPT", "This came with the demo, so it stays for the next visitor. What you add yourself, you can change or remove.");
        }
    }
}
