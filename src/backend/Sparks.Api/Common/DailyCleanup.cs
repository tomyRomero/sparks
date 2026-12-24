using Sparks.Api.Auth.Services;
using Sparks.Api.Storage.Services;

namespace Sparks.Api.Common;

/// <summary>
/// Runs at startup and then once a day. A serverless database pauses when nobody uses it, and cleaning up more often
/// would keep it running.
/// </summary>
public sealed class DailyCleanup(IServiceScopeFactory scopes, TimeProvider time, ILogger<DailyCleanup> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromDays(1), time);
        do
        {
            await TryAsync(services => services.GetRequiredService<UploadRegister>().SweepAsync(stoppingToken));
            await TryAsync(services => services.GetRequiredService<AuthService>().PurgeAsync(stoppingToken));
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private async Task TryAsync(Func<IServiceProvider, Task> cleanUp)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            await cleanUp(scope.ServiceProvider);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "A daily cleanup failed");
        }
    }
}
