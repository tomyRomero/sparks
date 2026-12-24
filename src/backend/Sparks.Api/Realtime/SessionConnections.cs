using System.Collections.Concurrent;
using Microsoft.AspNetCore.SignalR;
using Sparks.Api.Auth.Services;

namespace Sparks.Api.Realtime;

/// <summary>The open connections of each session, to close when it ends. In memory, for a single instance.</summary>
public sealed class SessionConnections
{
    private readonly ConcurrentDictionary<string, HubCallerContext> _open = new();

    public void Add(HubCallerContext connection) => _open[connection.ConnectionId] = connection;

    public void Remove(HubCallerContext connection) => _open.TryRemove(connection.ConnectionId, out _);

    public void Close(IReadOnlyCollection<long> sessionIds)
    {
        foreach (var connection in _open.Values.Where(open => sessionIds.Contains(open.User!.GetSessionId())))
        {
            connection.Abort();
        }
    }
}
