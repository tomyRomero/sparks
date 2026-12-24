using System.Globalization;
using Microsoft.AspNetCore.SignalR;

namespace Sparks.Api.Realtime;

public static class RealtimeExtensions
{
    public static IRealtimeClient Member(this IHubClients<IRealtimeClient> clients, long userId) =>
        clients.User(userId.ToString(CultureInfo.InvariantCulture));

    public static IRealtimeClient Members(this IHubClients<IRealtimeClient> clients, params long[] userIds) =>
        clients.Users(userIds.Select(id => id.ToString(CultureInfo.InvariantCulture)).ToList());

    public static IRealtimeClient Viewers(this IHubClients<IRealtimeClient> clients, long postId) =>
        clients.Group(PostGroup(postId));

    internal static string PostGroup(long postId) => $"post-{postId.ToString(CultureInfo.InvariantCulture)}";
}
