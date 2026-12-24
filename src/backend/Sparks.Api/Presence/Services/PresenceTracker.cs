using Microsoft.Extensions.Options;

namespace Sparks.Api.Presence.Services;

/// <summary>
/// A member stays online for <see cref="PresenceOptions.OfflineAfter"/> after their last tab closes. In memory, for a
/// single instance.
/// </summary>
public sealed class PresenceTracker(TimeProvider time, IOptions<PresenceOptions> options)
{
    private readonly Lock _gate = new();
    private readonly Dictionary<long, Connections> _members = [];

    /// <summary>True when the member wasn't online until now.</summary>
    public bool Connect(long userId)
    {
        lock (_gate)
        {
            if (_members.TryGetValue(userId, out var member))
            {
                member.Open++;
                member.LastClosedAt = null;
                return false;
            }

            _members[userId] = new Connections { Open = 1 };
            return true;
        }
    }

    public void Disconnect(long userId)
    {
        lock (_gate)
        {
            if (_members.TryGetValue(userId, out var member) && --member.Open == 0)
            {
                member.LastClosedAt = time.GetUtcNow();
            }
        }
    }

    public bool IsOnline(long userId)
    {
        lock (_gate)
        {
            return _members.ContainsKey(userId);
        }
    }

    public long[] OnlineIds()
    {
        lock (_gate)
        {
            return [.. _members.Keys];
        }
    }

    /// <summary>Returns each departure once, and forgets it.</summary>
    public IReadOnlyList<Departure> TakeDepartures()
    {
        var cutoff = time.GetUtcNow() - options.Value.OfflineAfter;
        lock (_gate)
        {
            List<Departure> departures = [];
            foreach (var (userId, member) in _members)
            {
                if (member.LastClosedAt is { } closedAt && closedAt <= cutoff)
                {
                    departures.Add(new Departure(userId, closedAt.UtcDateTime));
                }
            }

            foreach (var departure in departures)
            {
                _members.Remove(departure.UserId);
            }

            return departures;
        }
    }

    private sealed class Connections
    {
        public int Open;

        public DateTimeOffset? LastClosedAt;
    }
}

public readonly record struct Departure(long UserId, DateTime LeftAt);
