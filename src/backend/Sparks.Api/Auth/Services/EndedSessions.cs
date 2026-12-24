using System.Collections.Concurrent;
using Microsoft.Extensions.Options;
using Sparks.Api.Realtime;

namespace Sparks.Api.Auth.Services;

/// <summary>
/// Sessions that have ended while their access tokens are still good. In memory, for a single instance.
/// </summary>
public sealed class EndedSessions(IOptions<JwtOptions> jwt, SessionConnections connections, TimeProvider time)
{
    private readonly ConcurrentDictionary<long, DateTimeOffset> _ended = new();

    /// <summary>
    /// Call it once the sessions are ended in the database. If that transaction had to run again, pass the ids from both
    /// runs, because the second may find nothing left to end.
    /// </summary>
    public void Add(IReadOnlyCollection<long> sessionIds)
    {
        var now = time.GetUtcNow();
        foreach (var (id, until) in _ended)
        {
            if (until <= now)
            {
                _ended.TryRemove(id, out _);
            }
        }

        // Tokens issued for the session can't outlive this.
        var forgetAt = now + jwt.Value.AccessTokenLifetime;
        foreach (var id in sessionIds)
        {
            _ended[id] = forgetAt;
        }

        connections.Close(sessionIds);
    }

    public bool Contains(long sessionId) =>
        _ended.TryGetValue(sessionId, out var until) && until > time.GetUtcNow();
}
