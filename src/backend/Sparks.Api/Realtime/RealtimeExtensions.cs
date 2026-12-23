using System.Globalization;
using Microsoft.AspNetCore.SignalR;

namespace Sparks.Api.Realtime;

public static class RealtimeExtensions
{
    /// <summary>The connections of one member, in every tab they have open.</summary>
    public static IRealtimeClient Member(this IHubClients<IRealtimeClient> clients, long userId) =>
        clients.User(userId.ToString(CultureInfo.InvariantCulture));

    /// <summary>The connections of several members at once.</summary>
    public static IRealtimeClient Members(this IHubClients<IRealtimeClient> clients, params long[] userIds) =>
        clients.Users(userIds.Select(id => id.ToString(CultureInfo.InvariantCulture)).ToList());

    /// <summary>The connections with this post on screen (see <see cref="RealtimeHub.WatchPosts"/>).</summary>
    public static IRealtimeClient Viewers(this IHubClients<IRealtimeClient> clients, long postId) =>
        clients.Group(PostGroup(postId));

    internal static string PostGroup(long postId) => $"post-{postId.ToString(CultureInfo.InvariantCulture)}";
}
