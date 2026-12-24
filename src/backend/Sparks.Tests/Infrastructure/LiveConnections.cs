using Microsoft.AspNetCore.Http.Connections;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Extensions.DependencyInjection;
using Sparks.Api.Realtime;

namespace Sparks.Tests.Infrastructure;

internal static class LiveConnections
{
    private static readonly TimeSpan EventTimeout = TimeSpan.FromSeconds(10);

    /// <summary>Long polling, because the test server only carries plain HTTP.</summary>
    public static async Task<HubConnection> ConnectLiveAsync(this SparksApiFactory factory, string accessToken, CancellationToken ct)
    {
        var connection = new HubConnectionBuilder()
            .WithUrl(new Uri(factory.Server.BaseAddress, RealtimeHub.Path), options =>
            {
                options.Transports = HttpTransportType.LongPolling;
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                options.AccessTokenProvider = () => Task.FromResult<string?>(accessToken);
            })
            .AddJsonProtocol(json => json.PayloadSerializerOptions = ApiJson.Options)
            .Build();
        await connection.StartAsync(ct);
        return connection;
    }

    /// <summary>Listen before doing what sends the event.</summary>
    public static Task<T> NextAsync<T>(
        this HubConnection connection, string eventName, CancellationToken ct, Func<T, bool>? matches = null)
    {
        var received = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        connection.On<T>(eventName, payload =>
        {
            if (matches is null || matches(payload))
            {
                received.TrySetResult(payload);
            }
        });
        return received.Task.WaitAsync(EventTimeout, ct);
    }
}
