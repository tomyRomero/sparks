using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Sparks.Api.Common.Data;
using Sparks.Api.Presence.Models;
using Sparks.Api.Realtime;
using Sparks.Api.Storage.Services;
using Sparks.Api.Users.Models;

namespace Sparks.Api.Presence.Services;

public sealed class PresenceService(
    SparksDbContext db,
    PresenceTracker tracker,
    TimeProvider time,
    IHubContext<RealtimeHub, IRealtimeClient> hub,
    ILogger<PresenceService> logger)
{
    public static readonly TimeSpan AroundWindow = TimeSpan.FromDays(7);

    /// <summary>Only a member's first connection brings them online.</summary>
    public async Task ConnectedAsync(long userId, CancellationToken ct)
    {
        if (!tracker.Connect(userId))
        {
            return;
        }

        try
        {
            var now = time.GetUtcNow().UtcDateTime;
            await TrySetLastSeenAsync(userId, now, ct);
            await hub.Clients.All.PresenceChanged(new PresenceResponse(userId, Online: true, now));
        }
        catch
        {
            // OnDisconnectedAsync won't run for a connection that never opened.
            tracker.Disconnect(userId);
            throw;
        }
    }

    public void Disconnected(long userId) => tracker.Disconnect(userId);

    public async Task SweepAsync(CancellationToken ct)
    {
        foreach (var (userId, leftAt) in tracker.TakeDepartures())
        {
            await TrySetLastSeenAsync(userId, leftAt, ct);

            // They came back in the meantime, and that was announced instead.
            if (!tracker.IsOnline(userId))
            {
                await hub.Clients.All.PresenceChanged(new PresenceResponse(userId, Online: false, leftAt));
            }
        }
    }

    public async Task<IReadOnlyList<PresenceResponse>> GetAsync(IReadOnlyCollection<long> userIds, CancellationToken ct)
    {
        var members = await db.Users.AsNoTracking()
            .Where(user => userIds.Contains(user.Id))
            .Select(user => new { user.Id, user.LastSeenAt })
            .ToListAsync(ct);
        return [.. members.Select(member => new PresenceResponse(member.Id, tracker.IsOnline(member.Id), member.LastSeenAt))];
    }

    /// <summary>Everyone online first, then whoever was seen last in the past week.</summary>
    public async Task<IReadOnlyList<MemberPresenceResponse>> GetAroundAsync(long viewerId, int limit, CancellationToken ct)
    {
        var online = tracker.OnlineIds();
        var since = time.GetUtcNow().UtcDateTime - AroundWindow;
        var members = await db.Users.AsNoTracking()
            .Where(user => user.Id != viewerId && (online.Contains(user.Id) || user.LastSeenAt >= since))
            .OrderByDescending(user => online.Contains(user.Id))
            .ThenByDescending(user => user.LastSeenAt)
            .ThenBy(user => user.Id)
            .Take(limit)
            .Select(user => new
            {
                Summary = new UserSummary(user.Id, user.Username, user.DisplayName, FileUrls.Of(user.AvatarKey)),
                user.LastSeenAt,
            })
            .ToListAsync(ct);
        return [.. members.Select(member =>
            new MemberPresenceResponse(member.Summary, tracker.IsOnline(member.Summary.Id), member.LastSeenAt))];
    }

    /// <summary>
    /// Never moves back, in case a return and a departure are written out of order. A failure is only logged.
    /// </summary>
    private async Task TrySetLastSeenAsync(long userId, DateTime seenAt, CancellationToken ct)
    {
        DateTime? value = seenAt;
        try
        {
            await db.Users
                .Where(user => user.Id == userId && (user.LastSeenAt == null || user.LastSeenAt < seenAt))
                .ExecuteUpdateAsync(set => set.SetProperty(user => user.LastSeenAt, value), ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Couldn't save when member {UserId} was last seen", userId);
        }
    }
}
