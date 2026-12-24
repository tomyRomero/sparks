using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;

namespace Sparks.Tests.Common;

/// <summary>
/// Sits outside the whole pipeline, to see the status a request ends with after its client stopped listening.
/// </summary>
public sealed class RequestProbe : IStartupFilter
{
    public TaskCompletionSource Started { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

    public TaskCompletionSource<int> Finished { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(async (context, nextMiddleware) =>
        {
            await nextMiddleware(context);
            Finished.TrySetResult(context.Response.StatusCode);
        });
        next(app);
    };
}
