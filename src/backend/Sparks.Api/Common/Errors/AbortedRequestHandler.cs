using Microsoft.AspNetCore.Diagnostics;

namespace Sparks.Api.Common.Errors;

/// <summary>SqlClient reports a cancelled command as a <c>SqlException</c>, which would be logged as a 500.</summary>
public sealed class AbortedRequestHandler(ILogger<AbortedRequestHandler> logger) : IExceptionHandler
{
    public ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (!context.RequestAborted.IsCancellationRequested)
        {
            return ValueTask.FromResult(false);
        }

        logger.LogDebug("The client aborted the request; ignoring the {ExceptionType} it caused", exception.GetType().Name);
        context.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
        return ValueTask.FromResult(true);
    }
}
